<?php

namespace App\Services\Provider;

use App\Models\Portfolio;
use App\Models\PortfolioComment;
use App\Models\PortfolioLike;
use App\Models\PortfolioMedia;
use App\Models\PortfolioSave;
use App\Models\User;
use App\Support\MediaPaths;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class PortfolioService
{
    public const STATUSES = ['draft', 'pending', 'active', 'rejected'];

    public const CATEGORIES = [
        'Home Services' => ['Plumbing Work', 'Electrical Work', 'Painting', 'Furniture', 'Cleaning', 'Renovation'],
        'Vehicle' => ['Car Repair', 'Car Wash', 'Detailing', 'Tire Service'],
        'Technology' => ['Computer Repair', 'CCTV Installation', 'Network Setup', 'Software Projects'],
        'Construction' => ['Building', 'Welding', 'Metal Work', 'Interior Design'],
    ];

    public const MAX_IMAGES = 20;

    public const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png'];

    public const VIDEO_EXTENSIONS = ['mp4', 'mov'];

    public const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

    public const MEDIA_LABELS = ['before', 'after'];

    /** @return array<string, mixed> */
    public function meta(): array
    {
        return [
            'categories' => self::CATEGORIES,
            'statuses' => self::STATUSES,
            'media_labels' => self::MEDIA_LABELS,
            'max_images' => self::MAX_IMAGES,
            'max_video_bytes' => self::MAX_VIDEO_BYTES,
            'image_extensions' => self::IMAGE_EXTENSIONS,
            'video_extensions' => self::VIDEO_EXTENSIONS,
        ];
    }

    /** @param array<string, mixed> $data */
    public function create(User $user, array $data, string $submitAs = 'draft'): Portfolio
    {
        $portfolio = new Portfolio([
            'user_id' => $user->id,
            'status' => 'draft',
            'view_count' => 0,
            'like_count' => 0,
            'comment_count' => 0,
            'save_count' => 0,
        ]);

        $this->applyFields($portfolio, $data);
        $portfolio->save();

        if (in_array($submitAs, ['pending', 'publish', 'active'], true)) {
            return $this->publish($portfolio, $user);
        }

        return $portfolio->fresh(['user', 'media']);
    }

    /** @param array<string, mixed> $data */
    public function update(Portfolio $portfolio, User $user, array $data, ?string $submitAs = null): Portfolio
    {
        $this->assertOwner($portfolio, $user);

        $this->applyFields($portfolio, $data);

        if ($portfolio->status === 'rejected' && ! in_array($submitAs, ['pending', 'publish', 'active'], true)) {
            $portfolio->status = 'draft';
            $portfolio->rejection_reason = null;
        }

        $portfolio->save();

        if (in_array($submitAs, ['pending', 'publish', 'active'], true)) {
            return $this->publish($portfolio->fresh(), $user);
        }

        if ($submitAs === 'draft') {
            $portfolio->status = 'draft';
            $portfolio->save();
        }

        return $portfolio->fresh(['user', 'media']);
    }

    /** Providers publish directly — no admin approval required. */
    public function publish(Portfolio $portfolio, User $user): Portfolio
    {
        $this->assertOwner($portfolio, $user);
        $this->assertReadyForReview($portfolio);

        $portfolio->status = 'active';
        $portfolio->rejection_reason = null;
        $portfolio->reviewed_at = now();
        $portfolio->save();

        return $portfolio->fresh(['user', 'media']);
    }

    /** @deprecated Use publish() — portfolios go live immediately. */
    public function submitForReview(Portfolio $portfolio, User $user): Portfolio
    {
        return $this->publish($portfolio, $user);
    }

    public function destroy(Portfolio $portfolio, User $user): void
    {
        $this->assertOwner($portfolio, $user);
        $this->deleteMedia($portfolio);
        $portfolio->delete();
    }

    /** @return \Illuminate\Support\Collection<int, Portfolio> */
    public function mine(User $user)
    {
        return Portfolio::query()
            ->with(['user', 'media'])
            ->where('user_id', $user->id)
            ->orderByDesc('updated_at')
            ->get();
    }

    /** @return \Illuminate\Support\Collection<int, Portfolio> */
    public function feedByProvider(int $userId, ?User $viewer = null, int $limit = 40)
    {
        $q = Portfolio::query()
            ->with(['user', 'media'])
            ->where('user_id', $userId)
            ->where('status', 'active');

        if ($viewer) {
            $q->with([
                'likes' => fn ($s) => $s->where('user_id', $viewer->id),
                'saves' => fn ($s) => $s->where('user_id', $viewer->id),
            ]);
        }

        return $q->orderByDesc('completed_date')
            ->orderByDesc('created_at')
            ->limit($limit)
            ->get();
    }

    public function show(Portfolio $portfolio, ?User $viewer = null, bool $countView = true): Portfolio
    {
        if ($countView && $portfolio->status === 'active') {
            $portfolio->increment('view_count');
            $portfolio->refresh();
        }

        $portfolio->load(['user', 'media']);
        if ($viewer) {
            $portfolio->load([
                'likes' => fn ($s) => $s->where('user_id', $viewer->id),
                'saves' => fn ($s) => $s->where('user_id', $viewer->id),
            ]);
        }

        return $portfolio;
    }

    public function toggleLike(Portfolio $portfolio, User $user): array
    {
        if ($portfolio->status !== 'active') {
            throw ValidationException::withMessages(['portfolio' => 'Only published portfolio items can be liked.']);
        }

        $existing = PortfolioLike::query()
            ->where('portfolio_id', $portfolio->id)
            ->where('user_id', $user->id)
            ->first();

        if ($existing) {
            $existing->delete();
            $portfolio->like_count = max(0, (int) $portfolio->like_count - 1);
            $portfolio->save();

            return ['liked' => false, 'like_count' => (int) $portfolio->like_count];
        }

        PortfolioLike::create([
            'portfolio_id' => $portfolio->id,
            'user_id' => $user->id,
        ]);
        $portfolio->increment('like_count');

        return ['liked' => true, 'like_count' => (int) $portfolio->fresh()->like_count];
    }

    public function toggleSave(Portfolio $portfolio, User $user): array
    {
        if ($portfolio->status !== 'active') {
            throw ValidationException::withMessages(['portfolio' => 'Only published portfolio items can be saved.']);
        }

        $existing = PortfolioSave::query()
            ->where('portfolio_id', $portfolio->id)
            ->where('user_id', $user->id)
            ->first();

        if ($existing) {
            $existing->delete();
            $portfolio->save_count = max(0, (int) $portfolio->save_count - 1);
            $portfolio->save();

            return ['saved' => false, 'save_count' => (int) $portfolio->save_count];
        }

        PortfolioSave::create([
            'portfolio_id' => $portfolio->id,
            'user_id' => $user->id,
        ]);
        $portfolio->increment('save_count');

        return ['saved' => true, 'save_count' => (int) $portfolio->fresh()->save_count];
    }

    public function comment(Portfolio $portfolio, User $user, string $body, ?int $rating = null): PortfolioComment
    {
        if ($portfolio->status !== 'active') {
            throw ValidationException::withMessages(['portfolio' => 'Only published portfolio items can be commented on.']);
        }

        $body = trim($body);
        if ($body === '') {
            throw ValidationException::withMessages(['body' => 'Comment cannot be empty.']);
        }

        $comment = PortfolioComment::create([
            'portfolio_id' => $portfolio->id,
            'user_id' => $user->id,
            'body' => $body,
            'rating' => $rating,
        ]);
        $portfolio->increment('comment_count');

        return $comment->load('user');
    }

    /** @return \Illuminate\Support\Collection<int, PortfolioComment> */
    public function comments(Portfolio $portfolio, int $limit = 50)
    {
        return PortfolioComment::query()
            ->with('user')
            ->where('portfolio_id', $portfolio->id)
            ->orderByDesc('created_at')
            ->limit($limit)
            ->get();
    }

    /** @param list<UploadedFile> $files @param array<int, array<string, mixed>> $meta */
    public function storeMedia(Portfolio $portfolio, User $user, array $files, array $meta = []): Portfolio
    {
        $this->assertOwner($portfolio, $user);

        $imageCount = $portfolio->media()->where('media_type', 'image')->count();
        $sortOrder = (int) ($portfolio->media()->max('sort_order') ?? 0);

        foreach ($files as $i => $file) {
            if (! $file instanceof UploadedFile) {
                continue;
            }

            $ext = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: '');
            $isVideo = in_array($ext, self::VIDEO_EXTENSIONS, true);

            if ($isVideo) {
                if ($file->getSize() > self::MAX_VIDEO_BYTES) {
                    throw ValidationException::withMessages(['media' => 'Video files must be smaller than 100MB.']);
                }
            } else {
                if (! in_array($ext, self::IMAGE_EXTENSIONS, true)) {
                    throw ValidationException::withMessages(['media' => 'Images must be JPG or PNG files.']);
                }
                if ($imageCount >= self::MAX_IMAGES) {
                    continue;
                }
                $imageCount++;
            }

            $path = $this->storeFile($portfolio->user_id, $file, $isVideo ? 'video' : 'image');
            $itemMeta = $meta[$i] ?? [];
            $label = $itemMeta['label'] ?? null;

            $sortOrder++;
            $media = PortfolioMedia::create([
                'portfolio_id' => $portfolio->id,
                'media_type' => $isVideo ? 'video' : 'image',
                'media_path' => $path,
                'caption' => $itemMeta['caption'] ?? null,
                'label' => in_array($label, self::MEDIA_LABELS, true) ? $label : null,
                'sort_order' => $sortOrder,
            ]);

            if (! $portfolio->cover_path && ! $isVideo) {
                $portfolio->cover_path = $media->media_path;
            }
        }

        $portfolio->save();

        return $portfolio->fresh(['user', 'media']);
    }

    public function removeMedia(Portfolio $portfolio, User $user, int $mediaId): Portfolio
    {
        $this->assertOwner($portfolio, $user);

        $media = PortfolioMedia::query()
            ->where('portfolio_id', $portfolio->id)
            ->where('id', $mediaId)
            ->first();

        if ($media) {
            Storage::disk('public')->delete(array_filter([$media->media_path, $media->thumbnail_path]));
            if ($portfolio->cover_path === $media->media_path) {
                $portfolio->cover_path = null;
            }
            $media->delete();
        }

        $portfolio->save();

        return $portfolio->fresh(['user', 'media']);
    }

    /** @return \Illuminate\Support\Collection<int, Portfolio> */
    public function pendingForAdmin()
    {
        return Portfolio::query()
            ->with('user')
            ->where('status', 'pending')
            ->orderBy('created_at')
            ->get();
    }

    /** @return \Illuminate\Support\Collection<int, Portfolio> */
    public function allForAdmin(?string $status = null)
    {
        $q = Portfolio::query()->with(['user', 'media'])->orderByDesc('updated_at');
        if ($status && in_array($status, self::STATUSES, true)) {
            $q->where('status', $status);
        }

        return $q->limit(200)->get();
    }

    public function approve(Portfolio $portfolio, ?string $notes = null, ?int $adminId = null): Portfolio
    {
        $portfolio->status = 'active';
        $portfolio->rejection_reason = null;
        $portfolio->reviewed_at = now();
        $portfolio->reviewed_by = $adminId;
        $portfolio->save();

        return $portfolio->fresh(['user', 'media']);
    }

    public function reject(Portfolio $portfolio, ?string $reason = null, ?int $adminId = null): Portfolio
    {
        $portfolio->status = 'rejected';
        $portfolio->rejection_reason = $reason;
        $portfolio->reviewed_at = now();
        $portfolio->reviewed_by = $adminId;
        $portfolio->save();

        return $portfolio->fresh(['user', 'media']);
    }

    public function markVerifiedWork(Portfolio $portfolio, bool $verified = true, ?int $adminId = null): Portfolio
    {
        $portfolio->is_verified_work = $verified;
        $portfolio->reviewed_by = $adminId ?? $portfolio->reviewed_by;
        $portfolio->save();

        return $portfolio->fresh(['user', 'media']);
    }

    /** @param array<string, mixed> $data */
    protected function applyFields(Portfolio $portfolio, array $data): void
    {
        $map = [
            'title', 'category', 'subcategory', 'description', 'location',
            'completed_date', 'price_min', 'price_max', 'price_label',
            'warranty_available',
        ];

        foreach ($map as $key) {
            if (array_key_exists($key, $data) && $data[$key] !== null && $data[$key] !== '') {
                $portfolio->{$key} = $data[$key];
            }
        }

        if (isset($data['category']) && ! array_key_exists($data['category'], self::CATEGORIES)) {
            throw ValidationException::withMessages(['category' => 'Choose a valid category.']);
        }

        if (! empty($data['subcategory']) && ! empty($portfolio->category)) {
            $allowed = self::CATEGORIES[$portfolio->category] ?? [];
            if (! in_array($data['subcategory'], $allowed, true)) {
                throw ValidationException::withMessages(['subcategory' => 'Choose a valid subcategory for this category.']);
            }
        }
    }

    protected function assertOwner(Portfolio $portfolio, User $user): void
    {
        if ((int) $portfolio->user_id !== (int) $user->id) {
            throw ValidationException::withMessages(['portfolio' => 'You do not own this portfolio item.']);
        }
    }

    protected function assertReadyForReview(Portfolio $portfolio): void
    {
        $errors = [];
        if (! filled($portfolio->title)) {
            $errors['title'] = 'Title is required.';
        }
        if (! filled($portfolio->category)) {
            $portfolio->category = array_key_first(self::CATEGORIES) ?: 'Home Services';
            $portfolio->save();
        }
        if (! filled($portfolio->description)) {
            $errors['description'] = 'Description is required.';
        }
        if ($portfolio->media()->count() < 1) {
            $errors['media'] = 'Add at least one photo or video of your work.';
        }
        if ($errors) {
            throw ValidationException::withMessages($errors);
        }
    }

    protected function storeFile(int $userId, UploadedFile $file, string $prefix): string
    {
        $dir = MediaPaths::portfolioDir($userId);
        MediaPaths::ensureDirectory($dir);
        $ext = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: 'jpg');
        $name = $prefix.'_'.uniqid('', true).'.'.$ext;

        return $file->storeAs($dir, $name, 'public');
    }

    protected function deleteMedia(Portfolio $portfolio): void
    {
        $paths = array_filter(array_merge(
            [$portfolio->cover_path],
            $portfolio->media()->pluck('media_path')->all(),
            $portfolio->media()->pluck('thumbnail_path')->filter()->all(),
        ));
        foreach ($paths as $path) {
            Storage::disk('public')->delete($path);
        }
    }
}
