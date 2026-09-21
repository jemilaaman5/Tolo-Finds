<?php

namespace App\Http\Controllers;

use App\Models\Blog;
use App\Models\BlogCategory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class BlogManagementController extends Controller
{
    public function index(Request $request): Response
    {
        $search   = trim((string) $request->get('search', ''));
        $status   = $request->get('status', 'all');   // all | draft | published | archived
        $category = $request->get('category');        // category id or null
        $sort     = $request->get('sort', 'latest');  // latest | oldest | title | views

        $query = Blog::query()->with(['category:id,name', 'author:id,name']);

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('excerpt', 'like', "%{$search}%")
                  ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        if ($status !== 'all') {
            $query->where('status', $status);
        }

        if ($category) {
            $query->where('blog_category_id', $category);
        }

        match ($sort) {
            'oldest' => $query->oldest(),
            'title'  => $query->orderBy('title'),
            'views'  => $query->orderByDesc('views'),
            default  => $query->latest(),
        };

        $blogs = $query->paginate(12)->withQueryString()->through(
            fn (Blog $b) => $b->toAdminArray()
        );

        return Inertia::render('BlogManagement/Index', [
            'blogs' => $blogs,
            'filters' => [
                'search'   => $search,
                'status'   => $status,
                'category' => $category,
                'sort'     => $sort,
            ],
            'categories' => BlogCategory::orderBy('name')
                ->get(['id', 'name'])
                ->toArray(),
            'stats' => [
                'total'     => Blog::count(),
                'published' => Blog::where('status', 'published')->count(),
                'drafts'    => Blog::where('status', 'draft')->count(),
                'featured'  => Blog::where('is_featured', true)->count(),
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('BlogManagement/Create', [
            'categories' => BlogCategory::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);

        $data['author_id'] = $request->user()->id;

        if ($request->hasFile('featured_image_file')) {
            $data['featured_image'] = $request->file('featured_image_file')
                ->store('blogs', 'public');
        }

        $blog = Blog::create($data);

        return redirect()
            ->route('blog-management.index')
            ->with('success', "Blog \"{$blog->title}\" created successfully.");
    }

    public function edit(Blog $blog): Response
    {
        return Inertia::render('BlogManagement/Edit', [
            'blog'       => $blog->load(['category:id,name', 'author:id,name'])->toAdminArray(),
            'categories' => BlogCategory::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function update(Request $request, Blog $blog)
    {
        $data = $this->validated($request, $blog->id);

        if ($request->hasFile('featured_image_file')) {
            // delete old file
            if ($blog->featured_image && ! str_starts_with($blog->featured_image, 'http')) {
                Storage::disk('public')->delete($blog->featured_image);
            }
            $data['featured_image'] = $request->file('featured_image_file')
                ->store('blogs', 'public');
        }

        $blog->update($data);

        return redirect()
            ->route('blog-management.index')
            ->with('success', "Blog \"{$blog->title}\" updated successfully.");
    }

    public function destroy(Blog $blog)
    {
        if ($blog->featured_image && ! str_starts_with($blog->featured_image, 'http')) {
            Storage::disk('public')->delete($blog->featured_image);
        }

        $title = $blog->title;
        $blog->delete();

        return back()->with('success', "Blog \"{$title}\" deleted.");
    }

    /* ---------------- Helpers ---------------- */

    protected function validated(Request $request, ?int $ignoreId = null): array
    {
        $data = $request->validate([
            'title'            => ['required', 'string', 'max:255'],
            'slug'             => [
                'nullable', 'string', 'max:255',
                Rule::unique('blogs', 'slug')->ignore($ignoreId),
            ],
            'excerpt'          => ['nullable', 'string', 'max:1000'],
            'content'          => ['required', 'string'],
            'featured_image'   => ['nullable', 'string', 'max:2048'],
            'featured_image_file' => ['nullable', 'image', 'max:4096'],
            'blog_category_id' => ['nullable', 'exists:blog_categories,id'],
            'tags'             => ['nullable', 'array'],
            'tags.*'           => ['string', 'max:50'],
            'read_time'        => ['nullable', 'integer', 'min:0', 'max:600'],
            'is_featured'      => ['boolean'],
            'allow_comments'   => ['boolean'],
            'status'           => ['required', Rule::in(['draft', 'published', 'archived'])],
            'published_at'     => ['nullable', 'date'],
        ]);

        // Normalize slug
        $data['slug'] = ! empty($data['slug'])
            ? Str::slug($data['slug'])
            : Str::slug($data['title']);

        // Auto-set published_at when publishing
        if ($data['status'] === 'published' && empty($data['published_at'])) {
            $data['published_at'] = now();
        }

        // Auto-clear published_at if saving as draft
        if ($data['status'] === 'draft') {
            $data['published_at'] = null;
        }

        // Auto-estimate read time if not supplied
        if (empty($data['read_time'])) {
            $words = str_word_count(strip_tags($data['content'] ?? ''));
            $data['read_time'] = max(1, (int) ceil($words / 200));
        }

        unset($data['featured_image_file']);

        return $data;
    }
}