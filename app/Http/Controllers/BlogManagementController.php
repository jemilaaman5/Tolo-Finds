<?php

namespace App\Http\Controllers;

use App\Models\Blog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class BlogManagementController extends Controller
{
    /** Status values actually used by the blogs table. */
    public const STATUSES = ['draft', 'pending', 'published', 'archived', 'rejected'];

    /** Visibility values accepted by the blogs table. */
    public const VISIBILITIES = ['everyone', 'customers', 'providers'];

    /* ─────────── INDEX ─────────── */

    public function index(Request $request): Response
    {
        $search   = trim((string) $request->get('search', ''));
        $status   = $request->get('status', 'all');
        $category = $request->get('category');           // string, not ID
        $sort     = $request->get('sort', 'latest');

        $query = Blog::query()
            ->with('author:id,full_name,nickname,email,avatar_path,avatar_emoji');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('short_description', 'like', "%{$search}%")
                  ->orWhere('content', 'like', "%{$search}%")
                  ->orWhere('category', 'like', "%{$search}%");
            });
        }

        if ($status !== 'all' && in_array($status, self::STATUSES, true)) {
            $query->where('status', $status);
        }

        if ($category) {
            $query->where('category', $category);
        }

        match ($sort) {
            'oldest' => $query->oldest(),
            'title'  => $query->orderBy('title'),
            'views'  => $query->orderByDesc('view_count'),
            default  => $query->latest(),
        };

        $blogs = $query->paginate(12)->withQueryString()->through(
            fn (Blog $b) => $b->toAdminArray()
        );

        /* Distinct categories actually used in the table */
        $categories = Blog::query()
            ->select('category')
            ->whereNotNull('category')
            ->where('category', '!=', '')
            ->distinct()
            ->orderBy('category')
            ->pluck('category')
            ->map(fn ($name) => [
                'id'    => $name,               // category is a string, not an FK
                'name'  => $name,
                'slug'  => Str::slug($name),
            ])
            ->values()
            ->toArray();

        return Inertia::render('BlogManagement/Index', [
            'blogs' => $blogs,
            'filters' => [
                'search'   => $search,
                'status'   => $status,
                'category' => $category,
                'sort'     => $sort,
            ],
            'categories' => $categories,
            'statuses'   => self::STATUSES,
            'stats' => [
                'total'     => Blog::count(),
                'published' => Blog::where('status', 'published')->count(),
                'drafts'    => Blog::where('status', 'draft')->count(),
                'pending'   => Blog::where('status', 'pending')->count(),
                'views'     => (int) Blog::sum('view_count'),
            ],
        ]);
    }

    /* ─────────── CREATE ─────────── */

    public function create(): Response
    {
        return Inertia::render('BlogManagement/Create', [
            'categories'   => $this->categoryOptions(),
            'statuses'     => self::STATUSES,
            'visibilities' => self::VISIBILITIES,
        ]);
    }

    /* ─────────── STORE ─────────── */

    public function store(Request $request)
    {
        $data = $this->validated($request);

        $data['user_id']     = $request->user()->id;
        $data['author_role'] = $data['author_role'] ?? ($request->user()->role ?? 'marketing');
        $data['status']      = $data['status'] ?? 'draft';

        if ($request->hasFile('cover_file')) {
            $data['cover_path'] = $request->file('cover_file')->store('blogs', 'public');
        }

        // Gallery uploads (optional)
        if ($request->hasFile('gallery_files')) {
            $paths = [];
            foreach ($request->file('gallery_files') as $file) {
                $paths[] = $file->store('blogs/gallery', 'public');
            }
            $data['gallery_paths'] = $paths;
        }

        unset($data['cover_file'], $data['gallery_files']);

        $blog = Blog::create($data);

        return redirect()
            ->route('blog-management.index')
            ->with('success', "Blog \"{$blog->title}\" created successfully.");
    }

    /* ─────────── EDIT ─────────── */

    public function edit(Blog $blog): Response
    {
        $blog->load('author:id,full_name,nickname,email,avatar_path,avatar_emoji');

        return Inertia::render('BlogManagement/Edit', [
            'blog'         => $blog->toAdminArray(),
            'categories'   => $this->categoryOptions(),
            'statuses'     => self::STATUSES,
            'visibilities' => self::VISIBILITIES,
        ]);
    }

    /* ─────────── UPDATE ─────────── */

    public function update(Request $request, Blog $blog)
    {
        $data = $this->validated($request, $blog->id);

        if ($request->hasFile('cover_file')) {
            if ($blog->cover_path && ! str_starts_with($blog->cover_path, 'http')) {
                Storage::disk('public')->delete($blog->cover_path);
            }
            $data['cover_path'] = $request->file('cover_file')->store('blogs', 'public');
        }

        if ($request->hasFile('gallery_files')) {
            foreach ($blog->gallery_paths ?? [] as $old) {
                if (! str_starts_with($old, 'http')) {
                    Storage::disk('public')->delete($old);
                }
            }
            $paths = [];
            foreach ($request->file('gallery_files') as $file) {
                $paths[] = $file->store('blogs/gallery', 'public');
            }
            $data['gallery_paths'] = $paths;
        }

        unset($data['cover_file'], $data['gallery_files']);

        $blog->update($data);

        return redirect()
            ->route('blog-management.index')
            ->with('success', "Blog \"{$blog->title}\" updated successfully.");
    }

    /* ─────────── DESTROY ─────────── */

    public function destroy(Blog $blog)
    {
        if ($blog->cover_path && ! str_starts_with($blog->cover_path, 'http')) {
            Storage::disk('public')->delete($blog->cover_path);
        }
        foreach ($blog->gallery_paths ?? [] as $p) {
            if (! str_starts_with($p, 'http')) {
                Storage::disk('public')->delete($p);
            }
        }

        $title = $blog->title;
        $blog->delete();

        return back()->with('success', "Blog \"{$title}\" deleted.");
    }

    /* ─────────── Helpers ─────────── */

    protected function validated(Request $request, ?int $ignoreId = null): array
    {
        $data = $request->validate([
            'title'             => ['required', 'string', 'max:255'],
            'category'          => ['nullable', 'string', 'max:80'],
            'short_description' => ['nullable', 'string', 'max:1000'],
            'content'           => ['required', 'string'],

            'cover_file'        => ['nullable', 'image', 'max:4096'],
            'gallery_files'     => ['nullable', 'array'],
            'gallery_files.*'   => ['image', 'max:4096'],

            'tags'              => ['nullable', 'array'],
            'tags.*'            => ['string', 'max:50'],

            'visibility'        => ['nullable', Rule::in(self::VISIBILITIES)],
            'allow_comments'    => ['sometimes', 'in:0,1,true,false'],
            'allow_likes'       => ['sometimes', 'in:0,1,true,false'],
            'allow_sharing'     => ['sometimes', 'in:0,1,true,false'],

            'status'            => ['required', Rule::in(self::STATUSES)],
            'published_at'      => ['nullable', 'date'],
            'author_role'       => ['nullable', 'string', 'max:20'],
        ]);

        // Normalise booleans coming in as "0"/"1"/"true"/"false"
        foreach (['allow_comments', 'allow_likes', 'allow_sharing'] as $flag) {
            if (array_key_exists($flag, $data)) {
                $data[$flag] = in_array((string) $data[$flag], ['1', 'true'], true);
            }
        }

        // Auto-set published_at when publishing
        if (($data['status'] ?? null) === 'published' && empty($data['published_at'])) {
            $data['published_at'] = now();
        }
        if (($data['status'] ?? null) === 'draft') {
            $data['published_at'] = null;
        }

        unset($data['cover_file'], $data['gallery_files']);

        return $data;
    }

    /**
     * Distinct categories currently in use, formatted as {id, name, slug}.
     * Since `category` is a string column, `id` is the string itself.
     */
    protected function categoryOptions(): array
    {
        return Blog::query()
            ->select('category')
            ->whereNotNull('category')
            ->where('category', '!=', '')
            ->distinct()
            ->orderBy('category')
            ->pluck('category')
            ->map(fn ($name) => [
                'id'   => $name,
                'name' => $name,
                'slug' => Str::slug($name),
            ])
            ->values()
            ->toArray();
    }
}