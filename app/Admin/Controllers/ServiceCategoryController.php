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
        $grid->column('sort_order', __('Sort Order'))->text()->sortable();
        
        // Display image path/URL as plain text or use ->display() if you want an HTML tag
        $grid->column('image', __('Image'))->display(function ($image) {
            return $image ? "<img src='".(str_starts_with($image, 'http') ? $image : asset('storage/' . $image))."' width='40' />" : __('No Image');
        });
        
        $grid->column('name', __('Name'))->sortable()->searchable();
        $grid->column('slug', __('Slug'));
        
        $grid->column('status', __('Active'))->switch([
            'on'  => ['value' => 1, 'text' => 'YES', 'color' => 'primary'],
            'off' => ['value' => 0, 'text' => 'NO', 'color' => 'default'],
        ]);

        $grid->column('created_at', __('Created At'))->display(function ($createdAt) {
            return date('Y-m-d H:i', strtotime($createdAt));
        });

        $grid->filter(function ($filter) {
            $filter->disableIdFilter();
            $filter->like('name', __('Name'));
            $filter->equal('status', __('Status'))->select([
                1 => 'Active',
                0 => 'Inactive',
            ]);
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
        $show->field('image', __('Image'));
        $show->field('sort_order', __('Sort Order'));
        
        // Corrected: closed the label function properly before calling ->using()
        $show->field('status', __('Status'))->using([0 => 'Inactive', 1 => 'Active']);
        
        $show->field('created_at', __('Created At'));
        $show->field('updated_at', __('Updated At'));

        return $show;
    }

    protected function form()
    {
        $form = new Form(new ServiceCategory());

        $form->text('name', __('Name'))->rules('required|max:255');
        
        $form->text('slug', __('Slug'))
             ->help('Leave empty to generate automatically from the name.')
             ->rules('nullable|max:255');

        $form->textarea('description', __('Description'));

        // Replaced image uploader with a text field to avoid Intervention Image dependency
        $form->text('image', __('Image Path or URL'))
             ->help('Enter the storage path or external URL for the image.')
             ->rules('nullable|max:255');

        $form->number('sort_order', __('Sort Order'))
             ->default(0)
             ->rules('required|integer');

        $form->switch('status', __('Active Status'))
             ->default(1);

        $form->saving(function (Form $form) {
            if (empty($form->slug) && !empty($form->name)) {
                $form->slug = \Illuminate\Support\Str::slug($form->name);
            }
        });

        return $form;
    }
}