<?php

namespace App\Services\Content;

use App\Models\NewsPost;
use App\Models\User;
use App\Services\Notifications\AppNotificationService;
use App\Services\Push\PushNotificationService;
use App\Support\MediaPaths;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;

class NewsService
{
    public const CATEGORIES = [
        'Platform Update',
        'New Feature',
        'Maintenance',
        'Promotion',
        'Holiday',
        'Security',
        'Announcement',
        'Tips',
        'Community',
    ];

    public const PRIORITIES = ['low', 'normal', 'high', 'urgent'];

    public function __construct(
        protected AppNotificationService $notifications,
        protected PushNotificationService $push,
    ) {}

    public function ensureTables(): void
    {
        if (Schema::hasTable('news_posts')) {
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
            'priorities' => self::PRIORITIES,
        ];
    }

    /** @param array<string, mixed> $data */
    public function create(array $data, ?int $adminId = null): NewsPost
    {
        $this->ensureTables();
        $news = new NewsPost([
            'admin_id' => $adminId,
            'status' => 'draft',
            'priority' => 'normal',
            'audience' => ['all'],
            'send_push' => false,
            'show_in_notifications' => true,
            'pin_to_home' => false,
            'view_count' => 0,
        ]);
        $this->applyFields($news, $data);
        $news->save();

        if (($data['action'] ?? '') === 'publish') {
            return $this->publish($news);
        }

        return $news->fresh();
    }

    /** @param array<string, mixed> $data */
    public function update(NewsPost $news, array $data): NewsPost
    {
        $this->applyFields($news, $data);
        $news->save();

        if (($data['action'] ?? '') === 'publish') {
            return $this->publish($news->fresh());
        }

        return $news->fresh();
    }

    public function publish(NewsPost $news): NewsPost
    {
        $now = now();
        $schedule = $news->publish_at;

        if ($schedule && $schedule->isFuture()) {
            $news->status = 'scheduled';
            $news->save();

            return $news->fresh();
        }

        $news->status = 'published';
        $news->published_at = $now;
        $news->publish_at = $news->publish_at ?? $now;
        $news->save();

        $this->notifyAudience($news);

        return $news->fresh();
    }

    public function delete(NewsPost $news): void
    {
        foreach (array_filter(array_merge(
            [$news->banner_path, $news->video_path],
            $news->gallery_paths ?? [],
        )) as $path) {
            Storage::disk('public')->delete($path);
        }
        $news->delete();
    }

    public function feed(User $viewer, int $limit = 30)
    {
        $this->publishDue();

        return NewsPost::query()
            ->where('status', 'published')
            ->where(function ($w) {
                $w->whereNull('expires_at')->orWhere('expires_at', '>', now());
            })
            ->where(function ($w) {
                $w->whereNull('publish_at')->orWhere('publish_at', '<=', now());
            })
            ->get()
            ->filter(fn (NewsPost $n) => $this->visibleTo($n, $viewer))
            ->sortByDesc(fn (NewsPost $n) => ($n->pin_to_home ? '1' : '0').($n->published_at?->timestamp ?? 0))
            ->take($limit)
            ->values();
    }

    public function homePinned(User $viewer, int $limit = 5)
    {
        return $this->feed($viewer, 40)
            ->filter(fn (NewsPost $n) => $n->pin_to_home)
            ->take($limit)
            ->values();
    }

    public function show(NewsPost $news, ?User $viewer = null): NewsPost
    {
        if ($news->status === 'published') {
            $news->increment('view_count');
            $news->refresh();
        }

        return $news;
    }

    public function allForAdmin(?string $status = null)
    {
        $this->publishDue();
        $q = NewsPost::query()->orderByDesc('updated_at');
        if ($status && $status !== 'all') {
            $q->where('status', $status);
        }

        return $q->limit(200)->get();
    }

    public function publishDue(): int
    {
        $due = NewsPost::query()
            ->where('status', 'scheduled')
            ->where('publish_at', '<=', now())
            ->get();

        foreach ($due as $news) {
            $this->publish($news);
        }

        NewsPost::query()
            ->where('status', 'published')
            ->whereNotNull('expires_at')
            ->where('expires_at', '<', now())
            ->update(['status' => 'expired']);

        return $due->count();
    }

    public function storeBanner(NewsPost $news, UploadedFile $file): NewsPost
    {
        $dir = MediaPaths::ROOT.'/news';
        MediaPaths::ensureDirectory($dir);
        $ext = strtolower($file->getClientOriginalExtension() ?: 'jpg');
        $path = $file->storeAs($dir, 'banner_'.uniqid('', true).'.'.$ext, 'public');
        if ($news->banner_path) {
            Storage::disk('public')->delete($news->banner_path);
        }
        $news->banner_path = $path;
        $news->save();

        return $news->fresh();
    }

    /** @param list<UploadedFile> $files */
    public function storeGallery(NewsPost $news, array $files): NewsPost
    {
        $dir = MediaPaths::ROOT.'/news';
        MediaPaths::ensureDirectory($dir);
        $existing = $news->gallery_paths ?? [];
        foreach ($files as $i => $file) {
            $ext = strtolower($file->getClientOriginalExtension() ?: 'jpg');
            $existing[] = $file->storeAs($dir, 'gallery_'.$i.'_'.uniqid('', true).'.'.$ext, 'public');
        }
        $news->gallery_paths = array_values($existing);
        $news->save();

        return $news->fresh();
    }

    public function storeVideo(NewsPost $news, UploadedFile $file): NewsPost
    {
        $dir = MediaPaths::ROOT.'/news';
        MediaPaths::ensureDirectory($dir);
        $ext = strtolower($file->getClientOriginalExtension() ?: 'mp4');
        $path = $file->storeAs($dir, 'video_'.uniqid('', true).'.'.$ext, 'public');
        if ($news->video_path) {
            Storage::disk('public')->delete($news->video_path);
        }
        $news->video_path = $path;
        $news->save();

        return $news->fresh();
    }

    protected function notifyAudience(NewsPost $news): void
    {
        if (! $news->show_in_notifications && ! $news->send_push) {
            return;
        }

        $users = $this->audienceUsers($news);
        foreach ($users as $user) {
            try {
                if ($news->show_in_notifications) {
                    $this->notifications->create(
                        (int) $user->id,
                        'tolo_news',
                        $news->title,
                        $news->short_description ?: mb_substr(strip_tags($news->content), 0, 120),
                        ['news_id' => $news->id, 'category' => $news->category, 'priority' => $news->priority],
                    );
                }
                if ($news->send_push) {
                    $this->push->sendToUser(
                        (int) $user->id,
                        $news->title,
                        $news->short_description ?: 'New TOLO news',
                        ['type' => 'tolo_news', 'news_id' => (string) $news->id],
                    );
                }
            } catch (\Throwable $e) {
                Log::warning('News notify failed', ['user' => $user->id, 'error' => $e->getMessage()]);
            }
        }
    }

    /** @return \Illuminate\Support\Collection<int, User> */
    protected function audienceUsers(NewsPost $news)
    {
        $audience = $news->audience ?? ['all'];
        $q = User::query()->where('is_active', true);

        if (in_array('all', $audience, true)) {
            return $q->limit(5000)->get();
        }

        $q->where(function ($w) use ($audience) {
            if (in_array('customers', $audience, true)) {
                $w->orWhere('role', 'customer');
            }
            if (in_array('providers', $audience, true) || in_array('verified_providers', $audience, true)) {
                $w->orWhere('role', 'provider');
            }
            if (in_array('verified_customers', $audience, true)) {
                $w->orWhere(function ($c) {
                    $c->where('role', 'customer')->where('identity_status', 'approved');
                });
            }
        });

        $users = $q->limit(5000)->get();

        if (in_array('verified_providers', $audience, true) && ! in_array('providers', $audience, true)) {
            $users = $users->filter(function (User $u) {
                if (! $u->isProvider()) {
                    return in_array('customers', $u->role === 'customer' ? ['customers'] : [], true);
                }
                $u->loadMissing('providerProfile');

                return (bool) ($u->providerProfile?->is_verified_badge);
            })->values();
        }

        return $users;
    }

    protected function visibleTo(NewsPost $news, User $viewer): bool
    {
        $audience = $news->audience ?? ['all'];
        if (in_array('all', $audience, true)) {
            return true;
        }
        if ($viewer->isProvider()) {
            if (in_array('providers', $audience, true)) {
                return true;
            }
            if (in_array('verified_providers', $audience, true)) {
                $viewer->loadMissing('providerProfile');

                return (bool) ($viewer->providerProfile?->is_verified_badge);
            }

            return false;
        }
        if (in_array('customers', $audience, true)) {
            return true;
        }
        if (in_array('verified_customers', $audience, true)) {
            return ($viewer->identity_status ?? '') === 'approved';
        }

        return false;
    }

    /** @param array<string, mixed> $data */
    protected function applyFields(NewsPost $news, array $data): void
    {
        foreach (['title', 'category', 'short_description', 'content', 'priority'] as $key) {
            if (array_key_exists($key, $data) && $data[$key] !== null && $data[$key] !== '') {
                $news->{$key} = $data[$key];
            }
        }
        foreach (['send_push', 'show_in_notifications', 'pin_to_home'] as $key) {
            if (array_key_exists($key, $data)) {
                $news->{$key} = filter_var($data[$key], FILTER_VALIDATE_BOOLEAN);
            }
        }
        if (isset($data['audience'])) {
            $aud = is_string($data['audience'])
                ? array_values(array_filter(array_map('trim', explode(',', $data['audience']))))
                : (is_array($data['audience']) ? $data['audience'] : ['all']);
            $news->audience = $aud ?: ['all'];
        }
        if (! empty($data['publish_at'])) {
            $news->publish_at = $data['publish_at'];
        }
        if (array_key_exists('expires_at', $data)) {
            $news->expires_at = $data['expires_at'] ?: null;
        }
    }
}
