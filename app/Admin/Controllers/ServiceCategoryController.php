<?php

namespace App\Admin\Controllers;

use App\Models\ServiceCategory;
use OpenAdmin\Admin\Controllers\AdminController;
use OpenAdmin\Admin\Form;
use OpenAdmin\Admin\Grid;
use OpenAdmin\Admin\Show;
use Illuminate\Support\Str;

class ServiceCategoryController extends AdminController
{
    protected $title = 'Service Categories';

    /* =====================================================================
     | GRID
     * =================================================================== */
    protected function grid()
    {
        $grid = new Grid(new ServiceCategory());

        $grid->model()->with(['parent'])->ordered();

        /* ---- Quick search -------------------------------------------- */
        $grid->quickSearch(function ($model, $query) {
            $model->where(function ($q) use ($query) {
                $q->where('name', 'like', "%{$query}%")
                  ->orWhere('slug', 'like', "%{$query}%");
            });
        });

        $grid->column('id', __('ID'))->sortable();

        $grid->column('sort_order', __('Sort'))->sortable();

        /* icon = FontAwesome class string, e.g. "fas fa-concierge-bell" */
        $grid->column('icon', __('Icon'))->display(function ($value) {
            if ($value) {
                return "<i class='{$value}' style='font-size:18px;'></i> <code>{$value}</code>";
            }
            return $this->emoji ?: '—';
        });

        $grid->column('name', __('Name'))->sortable();

        $grid->column('parent.name', __('Parent'))->default('—');

        $grid->column('slug', __('Slug'))->hide();

        $grid->column('is_visible', __('Visible'))->bool();

        $grid->column('created_at', __('Created'))
            ->display(fn ($v) => $v ? date('Y-m-d H:i', strtotime($v)) : '—')
            ->sortable();

        /* ---- Filters ------------------------------------------------- */
        $grid->filter(function ($filter) {
            $filter->disableIdFilter();

            $filter->like('name', 'Name');
            $filter->like('slug', 'Slug');

            $filter->equal('parent_id', 'Parent')
                ->select(
                    ServiceCategory::query()
                        ->orderBy('name')
                        ->pluck('name', 'id')
                        ->prepend('— Root —', '')
                );

            $filter->equal('is_visible', 'Visible')->radio([
                1 => 'Yes',
                0 => 'No',
            ]);
        });

        return $grid;
    }

    /* =====================================================================
     | DETAIL
     * =================================================================== */
    protected function detail($id)
    {
        $show = new Show(ServiceCategory::with(['parent'])->findOrFail($id));

        $show->field('id', __('ID'));
        $show->field('name', __('Name'));
        $show->field('slug', __('Slug'));

        $show->field('parent.name', __('Parent'))->default('—');

        /* Icon is a FontAwesome class, not an uploaded file */
        $show->field('icon', __('Icon'))->as(function ($value) {
            if ($value) {
                return "<i class='{$value}' style='font-size:32px;'></i> <code>{$value}</code>";
            }
            return '—';
        })->unescape();

        $show->field('emoji', __('Emoji'))->default('—');
        $show->field('description', __('Description'))->default('—');

        $show->field('sort_order', __('Sort Order'));
        $show->field('is_visible', __('Visible'))->using([1 => 'Yes', 0 => 'No']);

        $show->field('created_at', __('Created At'));
        $show->field('updated_at', __('Updated At'));

        return $show;
    }

    /* =====================================================================
     | FORM
     * =================================================================== */
    protected function form()
    {
        $form = new Form(new ServiceCategory());

        $id = $form->model()->id;

        /* Parent options — excludes self on edit */
        $parentOptions = ServiceCategory::query()
            ->when($id, fn ($q) => $q->where('id', '!=', $id))
            ->orderBy('name')
            ->pluck('name', 'id')
            ->prepend('— Root category —', '');

        $form->select('parent_id', __('Parent Category'))
            ->options($parentOptions)
            ->default('');

        $form->text('name', __('Name'))
            ->rules('required|string|max:255');

        $form->text('slug', __('Slug'))
            ->help('Leave empty to auto-generate from the name.')
            ->rules("nullable|string|max:255|unique:service_categories,slug,{$id}");

        $form->textarea('description', __('Description'))->rows(3);

        /* icon is a class string, not an upload */
        $form->text('icon', __('Icon (FontAwesome class)'))
            ->help('e.g. fas fa-concierge-bell — leave empty to use the emoji instead.')
            ->rules('nullable|string|max:128');

        $form->text('emoji', __('Emoji'))
            ->help('Optional single emoji, e.g. 🛠️')
            ->rules('nullable|string|max:16');

        $form->number('sort_order', __('Sort Order'))
            ->default(0)
            ->rules('required|integer|min:0');

        $form->switch('is_visible', __('Visible'))->default(1);

        $form->saving(function (Form $form) {
            if (empty($form->slug) && ! empty($form->name)) {
                $form->slug = Str::slug($form->name);
            }

            if ($form->parent_id === '' || $form->parent_id === null) {
                $form->parent_id = null;
            }
        });

        return $form;
    }
}