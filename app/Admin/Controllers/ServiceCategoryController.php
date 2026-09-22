<?php

namespace App\Admin\Controllers;

use App\Models\ServiceCategory;
use OpenAdmin\Admin\Controllers\AdminController;
use OpenAdmin\Admin\Form;
use OpenAdmin\Admin\Grid;
use OpenAdmin\Admin\Show;

class ServiceCategoryController extends AdminController
{
    protected $title = 'Service Categories';

    protected function grid()
    {
        $grid = new Grid(new ServiceCategory());

        $grid->model()->ordered();

        $grid->column('id', __('ID'))->sortable();
        $grid->column('sort_order', __('Sort Order'))->sortable();

        $grid->column('image', __('Image'))->display(function ($image) {
            if (! $image) {
                return '<span class="text-muted">No Image</span>';
            }
            $url = str_starts_with($image, 'http')
                ? $image
                : asset('storage/' . $image);

            return "<img src='{$url}' style='width:44px; height:44px; object-fit:cover; border-radius:6px;' />";
        });

        $grid->column('name', __('Name'))->sortable()->searchable();
        $grid->column('slug', __('Slug'))->hide();

        $grid->column('status', __('Active'))->switch([
            'on'  => ['value' => 1, 'text' => 'YES', 'color' => 'primary'],
            'off' => ['value' => 0, 'text' => 'NO',  'color' => 'default'],
        ]);

        $grid->column('created_at', __('Created At'))->display(
            fn ($v) => date('Y-m-d H:i', strtotime($v))
        );

        $grid->filter(function ($filter) {
            $filter->disableIdFilter();
            $filter->like('name', __('Name'));
            $filter->equal('status', __('Status'))->select([1 => 'Active', 0 => 'Inactive']);
        });

        return $grid;
    }

    protected function detail($id)
    {
        $show = new Show(ServiceCategory::findOrFail($id));

        $show->field('id', __('ID'));
        $show->field('name', __('Name'));
        $show->field('slug', __('Slug'));
        $show->field('description', __('Description'));

        $show->field('image', __('Image'))->image(); // renders <img> tag

        $show->field('sort_order', __('Sort Order'));
        $show->field('status', __('Status'))->using([0 => 'Inactive', 1 => 'Active']);
        $show->field('created_at', __('Created At'));
        $show->field('updated_at', __('Updated At'));

        return $show;
    }

    protected function form()
    {
        $form = new Form(new ServiceCategory());

        $form->text('name', __('Name'))
            ->rules('required|max:255');

        $form->text('slug', __('Slug'))
            ->help('Leave empty to auto-generate from the name.')
            ->rules('nullable|max:255');

        $form->textarea('description', __('Description'));

        // ✅ Real upload — no Intervention Image needed
        $form->image('image', __('Image'))
            ->uniqueName()
            ->move('service-categories')
            ->help('JPG / PNG / WEBP · max 2 MB. Saved to storage/app/public/service-categories/')
            ->rules('nullable|image|max:2048');

        $form->number('sort_order', __('Sort Order'))
            ->default(0)
            ->rules('required|integer|min:0');

        $form->switch('status', __('Active Status'))->default(1);

        $form->saving(function (Form $form) {
            if (empty($form->slug) && ! empty($form->name)) {
                $form->slug = \Illuminate\Support\Str::slug($form->name);
            }
        });

        return $form;
    }
}