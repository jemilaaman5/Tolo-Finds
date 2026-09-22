<?php

namespace App\Admin\Controllers;

use App\Models\Partner;
use OpenAdmin\Admin\Controllers\AdminController;
use OpenAdmin\Admin\Form;
use OpenAdmin\Admin\Grid;
use OpenAdmin\Admin\Show;

class PartnerController extends AdminController
{
    protected $title = 'Partners';

    protected function grid()
    {
        $grid = new Grid(new Partner());

        $grid->model()->ordered();

        $grid->column('id', __('ID'))->sortable();
        $grid->column('sort_order', __('Sort Order'))->text()->sortable();

        $grid->column('logo', __('Logo'))->display(function ($logo) {
            return $logo
                ? "<img src='".(str_starts_with($logo, 'http') ? $logo : asset('storage/' . $logo))."' width='40' style='border-radius:6px; object-fit:contain;' />"
                : __('No Logo');
        });

        $grid->column('name', __('Name'))->sortable()->searchable();
        $grid->column('partnership_type', __('Type'))->sortable();

        $grid->column('is_featured', __('Featured'))->switch([
            'on'  => ['value' => 1, 'text' => 'YES', 'color' => 'success'],
            'off' => ['value' => 0, 'text' => 'NO', 'color' => 'default'],
        ]);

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
            $filter->equal('partnership_type', __('Partnership Type'));
            $filter->equal('status', __('Status'))->select([
                1 => 'Active',
                0 => 'Inactive',
            ]);
            $filter->equal('is_featured', __('Featured'))->select([
                1 => 'Yes',
                0 => 'No',
            ]);
        });

        return $grid;
    }

    protected function detail($id)
    {
        $show = new Show(Partner::findOrFail($id));

        $show->field('id', __('ID'));
        $show->field('name', __('Name'));
        $show->field('slug', __('Slug'));
        $show->field('logo', __('Logo'))->image();
        $show->field('website_url', __('Website URL'))->link();
        $show->field('partnership_type', __('Partnership Type'));
        $show->field('description', __('Description'));
        $show->field('since_date', __('Since Date'));
        $show->field('sort_order', __('Sort Order'));
        $show->field('is_featured', __('Featured'))->using([0 => 'No', 1 => 'Yes']);
        $show->field('status', __('Status'))->using([0 => 'Inactive', 1 => 'Active']);
        $show->field('created_at', __('Created At'));
        $show->field('updated_at', __('Updated At'));

        return $show;
    }

    protected function form()
    {
        $form = new Form(new Partner());

        $form->text('name', __('Name'))->rules('required|max:255');

        $form->text('slug', __('Slug'))
             ->help('Leave empty to generate automatically from the name.')
             ->rules('nullable|max:255');

        // 👇 Real uploader
        $form->image('logo', __('Logo'))
             ->uniqueName()
             ->move('partners')
             ->help('PNG or JPG, transparent background recommended. Max 2 MB.')
             ->rules('nullable|image|max:2048');

        $form->url('website_url', __('Website URL'))
             ->rules('nullable|url|max:255');

        $form->text('partnership_type', __('Partnership Type'))
             ->rules('nullable|max:100');

        $form->textarea('description', __('Description'));

        $form->date('since_date', __('Partnership Since Date'))
             ->default(date('Y-m-d'));

        $form->number('sort_order', __('Sort Order'))
             ->default(0)
             ->rules('required|integer');

        $form->switch('is_featured', __('Featured Partner'))
             ->default(0);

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