<?php

namespace App\Services\Content;

use App\Models\Blog;
use App\Models\BlogComment;
use App\Models\BlogLike;
use App\Models\BlogReport;
use App\Models\BlogSave;
use App\Models\User;
use App\Support\MediaPaths;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class BlogService
{
    public const CATEGORIES = [
        'Tips & Tricks',
        'Home Improvement',
        'Electrical',
        'Plumbing',
        'Cleaning',
        'Technology',
        'Success Story',
        'Safety',
        'DIY',
        'Business',
    ];

    public const TAGS = ['Electrical', 'Repair', 'Home', 'Safety', 'Plumbing', 'DIY', 'Tips'];

    public const VISIBILITIES = ['everyone', 'customers', 'providers'];

    public function ensureTables(): void
    {
        if (Schema::hasTable('blogs')) {
            return;
        }
        try {
            DB::unprepared(file_get_contents(database_path('sql/create_blogs_and_news.sql')));
        } catch (\Throwable) {
        }
    }

    public function meta(): array
    {
        return [
            'categories' => self::CATEGORIES,
            'suggested_tags' => self::TAGS,
            'visibilities' => self::VISIBILITIES,
        ];
    }

    /** @param array<string, mixed> $data */
    public function create(User $user, array $data, string $action = 'draft'): Blog
    {
        $this->ensureTables();
        $blog = new Blog([
            'user_id' => $user->id,
            'author_role' => $user->isProvider() ? 'provider' : 'customer',
            'status' => 'draft',
            'allow_comments' => true,
            'allow_likes' => true,
            'allow_sharing' => true,
            'visibility' => 'everyone',
            'view_count' => 0,
            'like_count' => 0,
            'comment_count' => 0,
            'share_count' => 0,
            'save_count' => 0,
        ]);
        $this->applyFields($blog, $data);
        $blog->save();

        if ($action === 'publish') {
            return $this->submit($blog, $user);
        }

        return $blog->fresh(['user']);
    }

    /** @param array<string, mixed> $data */
    public function update(Blog $blog, User $user, array $data, ?string $action = null): Blog
    {
        $this->assertOwner($blog, $user);
        $this->applyFields($blog, $data);
        if (in_array($blog->status, ['rejected', 'published'], true) && $action !== 'publish') {
            // keep status unless publishing again
        }
        $blog->save();

        if ($action === 'publish') {
            return $this->submit($blog->fresh(), $user);
        }
        if ($action === 'draft') {
            $blog->status = 'draft';
            $blog->save();
        }

        return $blog->fresh(['user']);
    }

    public function submit(Blog $blog, User $user): Blog
    {
        $this->assertOwner($blog, $user);
        if (! filled($blog->title) || ! filled($blog->category) || ! filled($blog->content)) {
            throw ValidationException::withMessages([
                'title' => 'Title, category, and content are required to publish.',
            ]);
        }
        // Auto-publish for now; admin can still reject via reports / moderation queue.
        $blog->status = 'published';
        $blog->published_at = now();
        $blog->rejection_reason = null;
        $blog->save();

        return $blog->fresh(['user']);
    }

    public function delete(Blog $blog, User $user): void
    {
        $this->assertOwner($blog, $user);
        $this->deleteMedia($blog);
        $blog->delete();
    }

    public function feed(User $viewer, ?string $category = null, int $limit = 40)
    {
        $audience = $viewer->isProvider() ? 'providers' : 'customers';

        $q = Blog::query()
            ->with(['user'])
            ->where('status', 'published')
            ->where(function ($w) use ($audience) {
                $w->where('visibility', 'everyone')->orWhere('visibility', $audience);
            })
            ->orderByDesc('published_at');

        if ($category) {
            $q->where('category', $category);
        }

        return $q->limit($limit)->get();
    }

    public function mine(User $user)
    {
        return Blog::query()
            ->with('user')
            ->where('user_id', $user->id)
            ->orderByDesc('updated_at')
            ->get();
    }

    public function show(Blog $blog, ?User $viewer = null, bool $countView = true): Blog
    {
        $isOwner = $viewer && (int) $viewer->id === (int) $blog->user_id;
        if (! $isOwner && $blog->status !== 'published') {
            throw ValidationException::withMessages(['blog' => 'Blog not available.']);
        }
        if ($countView && $blog->status === 'published' && ! $isOwner) {
            $blog->increment('view_count');
            $blog->refresh();
        }
        $blog->load(['user', 'comments.user']);
        if ($viewer) {
            $blog->load([
                'likes' => fn ($q) => $q->where('user_id', $viewer->id),
                'saves' => fn ($q) => $q->where('user_id', $viewer->id),
            ]);
        }

        return $blog;
    }

    public function toggleLike(Blog $blog, User $user): array
    {
        if (! $blog->allow_likes) {
            throw ValidationException::withMessages(['likes' => 'Likes are disabled.']);
        }
        $existing = BlogLike::query()->where('blog_id', $blog->id)->where('user_id', $user->id)->first();
        if ($existing) {
            $existing->delete();
            $blog->like_count = max(0, (int) $blog->like_count - 1);
            $blog->save();

            return ['liked' => false, 'like_count' => $blog->like_count];
        }
        BlogLike::create(['blog_id' => $blog->id, 'user_id' => $user->id]);
        $blog->increment('like_count');

        return ['liked' => true, 'like_count' => $blog->fresh()->like_count];
    }

    public function toggleSave(Blog $blog, User $user): array
    {
        $existing = BlogSave::query()->where('blog_id', $blog->id)->where('user_id', $user->id)->first();
        if ($existing) {
            $existing->delete();
            $blog->save_count = max(0, (int) $blog->save_count - 1);
            $blog->save();

            return ['saved' => false, 'save_count' => $blog->save_count];
        }
        BlogSave::create(['blog_id' => $blog->id, 'user_id' => $user->id]);
        $blog->increment('save_count');

        return ['saved' => true, 'save_count' => $blog->fresh()->save_count];
    }

    public function comment(Blog $blog, User $user, string $body): BlogComment
    {
        if (! $blog->allow_comments) {
            throw ValidationException::withMessages(['comments' => 'Comments are disabled.']);
        }
        $comment = BlogComment::create([
            'blog_id' => $blog->id,
            'user_id' => $user->id,
            'body' => $body,
        ]);
        $blog->increment('comment_count');

        return $comment->load('user');
    }

    public function share(Blog $blog): array
    {
        if (! $blog->allow_sharing) {
            throw ValidationException::withMessages(['share' => 'Sharing is disabled.']);
        }
        $blog->increment('share_count');

        return ['share_count' => $blog->fresh()->share_count];
    }

    public function report(Blog $blog, User $user, string $reason, ?string $details = null): void
    {
        BlogReport::create([
            'blog_id' => $blog->id,
            'user_id' => $user->id,
            'reason' => $reason,
            'details' => $details,
            'status' => 'open',
        ]);
    }

    public function pendingForAdmin()
    {
        return Blog::query()->with('user')->where('status', 'pending')->orderBy('created_at')->get();
    }

    public function reportsForAdmin()
    {
        return BlogReport::query()->with(['blog.user', 'user'])->where('status', 'open')->orderByDesc('created_at')->get();
    }

    public function approve(Blog $blog): Blog
    {
        $blog->status = 'published';
        $blog->published_at = $blog->published_at ?? now();
        $blog->rejection_reason = null;
        $blog->save();

        return $blog->fresh(['user']);
    }

    public function reject(Blog $blog, ?string $reason = null): Blog
    {
        $blog->status = 'rejected';
        $blog->rejection_reason = $reason;
        $blog->save();

        return $blog->fresh(['user']);
    }

    public function storeCover(Blog $blog, UploadedFile $file): Blog
    {
        $path = $this->storeFile($blog->user_id, $file, 'cover');
        if ($blog->cover_path) {
            Storage::disk('public')->delete($blog->cover_path);
        }
        $blog->cover_path = $path;
        $blog->save();

        return $blog->fresh(['user']);
    }

    /** @param list<UploadedFile> $files */
    public function storeGallery(Blog $blog, array $files): Blog
    {
        $existing = $blog->gallery_paths ?? [];
        foreach ($files as $i => $file) {
            if (count($existing) >= 10) {
                break;
            }
            $existing[] = $this->storeFile($blog->user_id, $file, 'gallery_'.$i);
        }
        $blog->gallery_paths = array_values($existing);
        $blog->save();

        return $blog->fresh(['user']);
    }

    /** @param array<string, mixed> $data */
    protected function applyFields(Blog $blog, array $data): void
    {
        foreach (['title', 'category', 'short_description', 'content', 'visibility'] as $key) {
            if (array_key_exists($key, $data) && $data[$key] !== null && $data[$key] !== '') {
                $blog->{$key} = $data[$key];
            }
        }
        foreach (['allow_comments', 'allow_likes', 'allow_sharing'] as $key) {
            if (array_key_exists($key, $data)) {
                $blog->{$key} = filter_var($data[$key], FILTER_VALIDATE_BOOLEAN);
            }
        }
        if (isset($data['tags'])) {
            $tags = is_string($data['tags'])
                ? array_values(array_filter(array_map('trim', explode(',', $data['tags']))))
                : (is_array($data['tags']) ? $data['tags'] : []);
            $blog->tags = array_values(array_unique($tags));
        }
    }

    protected function assertOwner(Blog $blog, User $user): void
    {
        if ((int) $blog->user_id !== (int) $user->id) {
            throw ValidationException::withMessages(['blog' => 'You do not own this blog.']);
        }
    }

    protected function storeFile(int $userId, UploadedFile $file, string $prefix): string
    {
        $dir = MediaPaths::ROOT.'/blogs/'.$userId;
        MediaPaths::ensureDirectory($dir);
        $ext = strtolower($file->getClientOriginalExtension() ?: 'jpg');

        return $file->storeAs($dir, $prefix.'_'.uniqid('', true).'.'.$ext, 'public');
    }

    protected function deleteMedia(Blog $blog): void
    {
        foreach (array_filter(array_merge([$blog->cover_path], $blog->gallery_paths ?? [])) as $path) {
            Storage::disk('public')->delete($path);
        }
    }
}
