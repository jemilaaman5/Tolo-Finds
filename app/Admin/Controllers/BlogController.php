<?php

namespace App\Admin\Controllers;

use App\Models\Blog;
use App\Models\User;
use OpenAdmin\Admin\Controllers\AdminController;
use OpenAdmin\Admin\Form;
use OpenAdmin\Admin\Grid;
use OpenAdmin\Admin\Show;

class BlogController extends AdminController
{
    protected $title = 'Blogs';

    /* =====================================================================
     | GRID
     * =================================================================== */
    protected function grid()
    {
        $grid = new Grid(new Blog());

        $grid->model()
            ->with(['author'])
            ->orderByDesc('id');

        /* ---- Quick search -------------------------------------------- */
        $grid->quickSearch(function ($model, $query) {
            $model->where(function ($q) use ($query) {
                $q->where('title', 'like', "%{$query}%")
                  ->orWhere('short_description', 'like', "%{$query}%")
                  ->orWhere('category', 'like', "%{$query}%");
            });
        });

        $grid->column('id', __('ID'))->sortable();

        $grid->column('cover_path', __('Cover'))->display(function ($value) {
            if ($value) {
                return "<img src='" . asset('storage/' . $value) . "' style='height:40px;width:60px;object-fit:cover;border-radius:4px;' />";
            }
            return '—';
        });

        $grid->column('title', __('Title'))->limit(50)->sortable();

        $grid->column('category', __('Category'))
            ->display(fn ($v) => $v ?: '—')
            ->label('info');

        $grid->column('author.name', __('Author'))
            ->display(fn ($v) => $v ?: '—');

        $grid->column('status', __('Status'))
            ->using([
                'draft'     => 'Draft',
                'pending'   => 'Pending',
                'published' => 'Published',
                'rejected'  => 'Rejected',
            ])
            ->label([
                'draft'     => 'default',
                'pending'   => 'warning',
                'published' => 'success',
                'rejected'  => 'danger',
            ]);

        $grid->column('visibility', __('Visibility'))
            ->using(['public' => 'Public', 'private' => 'Private'])
            ->label(['public' => 'primary', 'private' => 'default']);

        $grid->column('view_count', __('Views'))->sortable();

        $grid->column('published_at', __('Published'))
            ->display(fn ($v) => $v ? date('Y-m-d H:i', strtotime($v)) : '—')
            ->sortable();

        /* ---- Filters ------------------------------------------------- */
        $grid->filter(function ($filter) {
            $filter->disableIdFilter();

            $filter->like('title', 'Title');
            $filter->like('category', 'Category');

            $filter->equal('status', 'Status')->select([
                'draft'     => 'Draft',
                'pending'   => 'Pending',
                'published' => 'Published',
                'rejected'  => 'Rejected',
            ]);

            $filter->equal('visibility', 'Visibility')->select([
                'public'  => 'Public',
                'private' => 'Private',
            ]);

            $filter->equal('user_id', 'Author')
                ->select(User::query()->pluck('email', 'id'));

            $filter->between('published_at', 'Published')->datetime();
        });

        return $grid;
    }

    /* =====================================================================
     | DETAIL
     * =================================================================== */
    protected function detail($id)
    {
        $show = new Show(Blog::with(['author'])->findOrFail($id));

        $show->field('id', __('ID'));
        $show->field('title', __('Title'));

        /* Blog::slug() is a method returning a string — using 'slug'
         | as the field key would make OpenAdmin try to load it as a
         | relation. Use 'url_slug' as the key and resolve via closure. */
        $show->field('url_slug', __('Slug'))->as(fn () => $this->slug());

        $show->field('author.name', __('Author'))->default('—');
        $show->field('author_role', __('Author Role'))->default('—');
        $show->field('category', __('Category'))->default('—');

        $show->field('cover_path', __('Cover'))->as(function ($value) {
            return $value
                ? "<img src='" . asset('storage/' . $value) . "' style='max-height:200px;' />"
                : '—';
        })->unescape();

        $show->field('gallery_paths', __('Gallery'))->as(function ($paths) {
            if (empty($paths)) return '—';
            return collect($paths)->map(function ($p) {
                $url = str_starts_with($p, 'http') ? $p : asset('storage/' . $p);
                return "<img src='{$url}' style='height:80px;margin:2px;border-radius:4px;' />";
            })->implode(' ');
        })->unescape();

        $show->field('short_description', __('Short Description'))->default('—');

        $show->field('content', __('Content'))->unescape()->as(function ($v) {
            return $v ?: '—';
        });

        $show->field('tags', __('Tags'))->as(function ($tags) {
            return empty($tags) ? '—' : collect($tags)->implode(', ');
        });

        $show->field('visibility', __('Visibility'));
        $show->field('allow_comments', __('Allow Comments'))->using([1 => 'Yes', 0 => 'No']);
        $show->field('allow_likes', __('Allow Likes'))->using([1 => 'Yes', 0 => 'No']);
        $show->field('allow_sharing', __('Allow Sharing'))->using([1 => 'Yes', 0 => 'No']);

        $show->field('status', __('Status'))->using([
            'draft'     => 'Draft',
            'pending'   => 'Pending',
            'published' => 'Published',
            'rejected'  => 'Rejected',
        ]);

        $show->field('rejection_reason', __('Rejection Reason'))->default('—');

        $show->field('published_at', __('Published At'));
        $show->field('view_count', __('Views'));
        $show->field('like_count', __('Likes'));
        $show->field('comment_count', __('Comments'));
        $show->field('share_count', __('Shares'));
        $show->field('save_count', __('Saves'));

        $show->field('created_at', __('Created At'));
        $show->field('updated_at', __('Updated At'));

        return $show;
    }

    /* =====================================================================
     | FORM
     * =================================================================== */
    protected function form()
    {
        $form = new Form(new Blog());

        $id = $form->model()->id;

        /* -------------------- Content -------------------- */
        $form->tab('Content', function (Form $form) {

            $form->text('title', __('Title'))
                ->rules('required|string|max:255');

            $form->text('category', __('Category'))
                ->help('Free-form text (e.g. "Home Cleaning", "Plumbing").')
                ->rules('nullable|string|max:100');

            $form->textarea('short_description', __('Short Description'))
                ->rows(3)
                ->rules('nullable|string|max:500');

     $form->textarea('content', __('Content'))
    ->rows(20)
    ->rules('nullable|string');

            $form->tags('tags', __('Tags'))
                ->help('Comma-separated or Enter to confirm.');

            $form->image('cover_path', __('Cover Image'))
                ->uniqueName()
                ->move('blogs/covers')
                ->help('JPG / PNG / WEBP · max 4 MB.')
                ->rules('nullable|image|max:4096');

            $form->multipleImage('gallery_paths', __('Gallery'))
                ->uniqueName()
                ->move('blogs/gallery')
                ->removable()
                ->help('Optional. Multiple images allowed.')
                ->rules('nullable');
        });

        /* -------------------- Publishing -------------------- */
        $form->tab('Publishing', function (Form $form) {

            $form->select('status', __('Status'))
                ->options([
                    'draft'     => 'Draft',
                    'pending'   => 'Pending review',
                    'published' => 'Published',
                    'rejected'  => 'Rejected',
                ])
                ->default('draft')
                ->rules('required');

            $form->select('visibility', __('Visibility'))
                ->options([
                    'public'  => 'Public',
                    'private' => 'Private',
                ])
                ->default('public')
                ->rules('required');

            $form->datetime('published_at', __('Published At'))
                ->default(now())
                ->help('Only used when status = Published.');

            $form->textarea('rejection_reason', __('Rejection Reason'))
                ->rows(2)
                ->help('Shown to the author when status = Rejected.');

            $form->switch('allow_comments', __('Allow Comments'))->default(1);
            $form->switch('allow_likes', __('Allow Likes'))->default(1);
            $form->switch('allow_sharing', __('Allow Sharing'))->default(1);
        });

        /* -------------------- Author -------------------- */
        $form->tab('Author', function (Form $form) {

            $form->select('user_id', __('Author'))
                ->options(User::query()->pluck('email', 'id'))
                ->rules('required|exists:users,id');

            $form->text('author_role', __('Author Role'))
                ->help('Free-form label, e.g. "Admin", "Staff Writer".')
                ->rules('nullable|string|max:50');
        });

        /* -------------------- Stats (edit only) -------------------- */
        if ($id) {
            $form->tab('Stats', function (Form $form) {
                $form->display('view_count', __('Views'));
                $form->display('like_count', __('Likes'));
                $form->display('comment_count', __('Comments'));
                $form->display('share_count', __('Shares'));
                $form->display('save_count', __('Saves'));
            });
        }

        /* -------------------- Saving -------------------- */
        $form->saving(function (Form $form) {

            foreach (['category', 'short_description', 'rejection_reason', 'author_role', 'published_at'] as $field) {
                if ($form->{$field} === '') {
                    $form->{$field} = null;
                }
            }

            if ($form->status === 'published' && empty($form->published_at)) {
                $form->published_at = now();
            }
        });

        return $form;
    }
}