<?php

namespace App\Http\Controllers;

use App\Models\NewsPost;
use App\Services\Content\NewsService;
use App\Services\Support\ToloSchemaRepair;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class ToloNewsController extends Controller
{
    public function __construct(protected NewsService $news) {}

    /* ════════════════════════════════════════════════
     |  INDEX
     * ════════════════════════════════════════════════ */

    public function index(Request $request, ToloSchemaRepair $schemaRepair): Response
    {
        $schemaRepair->ensureBlogsAndNews();

        $status = $request->query('status', 'all');
        $search = trim((string) $request->query('q'));

        $posts = $this->news->allForAdmin($status);

        if ($search !== '' && $posts instanceof \Illuminate\Support\Collection) {
            $needle = mb_strtolower($search);
            $posts = $posts->filter(fn ($p) =>
                str_contains(mb_strtolower((string) $p->title), $needle) ||
                str_contains(mb_strtolower((string) $p->short_description), $needle)
            )->values();
        }

        $items = collect($posts)->map(fn (NewsPost $p) => $this->serialize($p))->values();

        $counts = [
            'all'       => $this->safeCount('all'),
            'draft'     => $this->safeCount('draft'),
            'scheduled' => $this->safeCount('scheduled'),
            'published' => $this->safeCount('published'),
        ];

        return Inertia::render('ToloNews/Index', [
            'posts'      => $items,
            'status'     => $status,
            'categories' => NewsService::CATEGORIES,
            'priorities' => NewsService::PRIORITIES,
            'stats'      => $counts,
            'filters'    => ['q' => $search],
        ]);
    }

    /* ════════════════════════════════════════════════
     |  STORE
     * ════════════════════════════════════════════════ */

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $data['action'] = $request->input('action', 'draft');

        $news = $this->news->create($data, Auth::id());
        $this->uploads($request, $news);

        return back()->with('success', 'News saved.');
    }

    /* ════════════════════════════════════════════════
     |  UPDATE
     * ════════════════════════════════════════════════ */

    public function update(Request $request, NewsPost $news)
    {
        $data = $this->validated($request);
        $data['action'] = $request->input('action');

        $this->news->update($news, $data);
        $this->uploads($request, $news->fresh());

        return back()->with('success', 'News updated.');
    }

    /* ════════════════════════════════════════════════
     |  PUBLISH
     * ════════════════════════════════════════════════ */

    public function publish(NewsPost $news)
    {
        $this->news->publish($news);

        return back()->with('success', 'News published.');
    }

    /* ════════════════════════════════════════════════
     |  DELETE
     * ════════════════════════════════════════════════ */

    public function destroy(NewsPost $news)
    {
        $this->news->delete($news);

        return back()->with('success', 'News deleted.');
    }

    /* ════════════════════════════════════════════════
     |  VALIDATION
     * ════════════════════════════════════════════════ */

    protected function validated(Request $request): array
    {
        $data = $request->validate([
            'title'             => ['required', 'string', 'max:200'],
            'category'          => ['required', 'string', 'max:80'],
            'short_description' => ['nullable', 'string', 'max:500'],
            'content'           => ['required', 'string'],
            'priority'          => ['nullable', 'string', 'in:' . implode(',', NewsService::PRIORITIES)],
            'audience'          => ['nullable', 'array'],
            'audience.*'        => ['string'],
            'publish_at'        => ['nullable', 'date'],
            'expires_at'        => ['nullable', 'date'],
            'send_push'         => ['nullable'],
            'show_in_notifications' => ['nullable'],
            'pin_to_home'       => ['nullable'],
            'action'            => ['nullable', 'string'],
            'banner'            => ['nullable', 'image', 'max:8192'],
            'gallery'           => ['nullable', 'array'],
            'gallery.*'         => ['image', 'max:8192'],
            'video'             => ['nullable', 'file', 'max:51200'],
        ]);

        $data['send_push']             = $request->boolean('send_push');
        $data['show_in_notifications'] = $request->boolean('show_in_notifications');
        $data['pin_to_home']           = $request->boolean('pin_to_home');

        if (empty($data['audience'])) {
            $data['audience'] = ['all'];
        }

        return $data;
    }

    /* ════════════════════════════════════════════════
     |  UPLOADS
     * ════════════════════════════════════════════════ */

    protected function uploads(Request $request, NewsPost $news): NewsPost
    {
        if ($request->hasFile('banner')) {
            $news = $this->news->storeBanner($news, $request->file('banner'));
        }

        if ($request->hasFile('gallery')) {
            $files = $request->file('gallery');
            if (! is_array($files)) {
                $files = [$files];
            }
            $news = $this->news->storeGallery($news, $files);
        }

        if ($request->hasFile('video')) {
            $news = $this->news->storeVideo($news, $request->file('video'));
        }

        return $news;
    }

    /* ════════════════════════════════════════════════
     |  HELPERS
     * ════════════════════════════════════════════════ */

    protected function safeCount(string $status): int
    {
        try {
            return collect($this->news->allForAdmin($status))->count();
        } catch (\Throwable) {
            return 0;
        }
    }

    protected function serialize(NewsPost $p): array
    {
        return [
            'id'                => $p->id,
            'title'             => $p->title,
            'slug'              => $p->slug ?? null,
            'category'          => $p->category,
            'short_description' => $p->short_description,
            'content'           => $p->content,
            'priority'          => $p->priority ?? 'normal',
            'status'            => $p->status ?? 'draft',
            'audience'          => is_array($p->audience) ? $p->audience : ['all'],
            'send_push'         => (bool) ($p->send_push ?? false),
            'show_in_notifications' => (bool) ($p->show_in_notifications ?? false),
            'pin_to_home'       => (bool) ($p->pin_to_home ?? false),

            'banner_url'        => $p->banner_url ?? null,
            'gallery'           => is_array($p->gallery ?? null) ? $p->gallery : [],
            'video_url'         => $p->video_url ?? null,

            'publish_at'        => $p->publish_at?->toIso8601String(),
            'expires_at'        => $p->expires_at?->toIso8601String(),
            'published_at'      => $p->published_at?->toIso8601String(),
            'created_at'        => $p->created_at?->toIso8601String(),
            'updated_at'        => $p->updated_at?->toIso8601String(),

            'author_id'         => $p->author_id ?? null,
            'author_name'       => $p->author?->display_name ?? $p->author?->full_name ?? null,
        ];
    }
}