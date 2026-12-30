<?php

namespace App\Admin\Controllers;

use App\Models\Vacancy;
use Carbon\Carbon;
use OpenAdmin\Admin\Controllers\AdminController;
use OpenAdmin\Admin\Form;
use OpenAdmin\Admin\Grid;
use OpenAdmin\Admin\Show;
use Illuminate\Support\Str;

class VacancyController extends AdminController
{
    /**
     * Title for current resource.
     *
     * @var string
     */
    protected $title = 'Vacancies';

    /**
     * Make a grid builder.
     *
     * @return Grid
     */
    protected function grid()
    {
        $grid = new Grid(new Vacancy());

        $grid->model()->withCount('applications');

        $grid->column('id', __('ID'))->sortable();
        $grid->column('title', __('Title'))->limit(40);
        $grid->column('slug', __('Slug'))->limit(30);
        $grid->column('department', __('Department'));
        $grid->column('location', __('Location'));
        $grid->column('type', __('Type'))->using([
            'full-time'  => 'Full Time',
            'part-time'  => 'Part Time',
            'contract'   => 'Contract',
            'internship' => 'Internship',
            'remote'     => 'Remote',
        ])->label([
            'full-time'  => 'success',
            'part-time'  => 'info',
            'contract'   => 'warning',
            'internship' => 'primary',
            'remote'     => 'default',
        ]);
        $grid->column('experience_level', __('Experience Level'));
        $grid->column('status', __('Status'))->using([
            'draft'     => 'Draft',
            'published' => 'Published',
            'closed'    => 'Closed',
        ])->label([
            'draft'     => 'default',
            'published' => 'success',
            'closed'    => 'danger',
        ]);
        $grid->column('posted_at', __('Posted At'))
            ->display(fn ($v) => $v ? Carbon::parse($v)->format('Y-m-d H:i') : '-')
            ->sortable();
        $grid->column('expires_at', __('Expires At'))
            ->display(fn ($v) => $v ? Carbon::parse($v)->format('Y-m-d H:i') : '-')
            ->sortable();
        $grid->column('applications_count', __('Applications'))
            ->display(fn ($count) => $count ?? 0);
        $grid->column('created_at', __('Created'))
            ->display(fn ($v) => $v ? Carbon::parse($v)->format('Y-m-d H:i') : '-')
            ->sortable()
            ->hide();

        $grid->filter(function ($filter) {
            $filter->disableIdFilter();
            $filter->like('title', __('Title'));
            $filter->equal('department', __('Department'));
            $filter->equal('location', __('Location'));
            $filter->equal('type', __('Type'))->select([
                'full-time'  => 'Full Time',
                'part-time'  => 'Part Time',
                'contract'   => 'Contract',
                'internship' => 'Internship',
                'remote'     => 'Remote',
            ]);
            $filter->equal('status', __('Status'))->select([
                'draft'     => 'Draft',
                'published' => 'Published',
                'closed'    => 'Closed',
            ]);
            $filter->between('posted_at', __('Posted At'))->datetime();
        });

        $grid->actions(function ($actions) {
            $actions->disableView();
        });

        $grid->quickSearch('title', 'department', 'location');

        return $grid;
    }

    /**
     * Make a show builder.
     *
     * @param mixed $id
     * @return Show
     */
    protected function detail($id)
    {
        $show = new Show(Vacancy::findOrFail($id));

        $show->field('id', __('ID'));
        $show->field('title', __('Title'));
        $show->field('slug', __('Slug'));
        $show->field('department', __('Department'));
        $show->field('location', __('Location'));
        $show->field('type', __('Type'));
        $show->field('experience_level', __('Experience Level'));
        $show->field('salary_range', __('Salary Range'));
        $show->field('short_description', __('Short Description'));
        $show->field('description', __('Description'));
        $show->field('responsibilities', __('Responsibilities'));
        $show->field('requirements', __('Requirements'));
        $show->field('benefits', __('Benefits'));
        $show->field('apply_email', __('Apply Email'));
        $show->field('status', __('Status'));
        $show->field('posted_at', __('Posted At'))
            ->as(fn ($v) => $v ? Carbon::parse($v)->format('Y-m-d H:i') : '-');
        $show->field('expires_at', __('Expires At'))
            ->as(fn ($v) => $v ? Carbon::parse($v)->format('Y-m-d H:i') : '-');
        $show->field('created_at', __('Created At'))
            ->as(fn ($v) => $v ? Carbon::parse($v)->format('Y-m-d H:i') : '-');
        $show->field('updated_at', __('Updated At'))
            ->as(fn ($v) => $v ? Carbon::parse($v)->format('Y-m-d H:i') : '-');

        $show->applications('Applications', function ($applications) {
            $applications->resource('/admin/vacancy-applications');
            $applications->column('id', __('ID'));
            $applications->column('name', __('Name'));
            $applications->column('email', __('Email'));
            $applications->column('created_at', __('Applied At'))
                ->display(fn ($v) => $v ? Carbon::parse($v)->format('Y-m-d H:i') : '-');
        });

        return $show;
    }

    /**
     * Make a form builder.
     *
     * @return Form
     */
protected function form()
{
    $form = new Form(new Vacancy());

    // ---------- Basic Info ----------
    $form->text('title', __('Title'))->required();
    $form->text('slug', __('Slug'))
        ->help('Leave blank to auto-generate from title');
    $form->text('department', __('Department'))->required();
    $form->text('location', __('Location'))->required();
    $form->select('type', __('Type'))->options([
        'full-time'  => 'Full Time',
        'part-time'  => 'Part Time',
        'contract'   => 'Contract',
        'internship' => 'Internship',
        'remote'     => 'Remote',
    ])->required();
    $form->text('experience_level', __('Experience Level'))
        ->help('e.g. Entry, Mid, Senior, Lead');
    $form->text('salary_range', __('Salary Range'))
        ->help('e.g. $50,000 - $70,000');
    $form->email('apply_email', __('Apply Email'))->required();
    $form->textarea('short_description', __('Short Description'))->rows(3)->required();

    // ---------- Content ----------
    $form->textarea('description', __('Description'))->rows(10);

    $form->textarea('responsibilities_text', __('Responsibilities'))
        ->rows(5)
        ->help('Enter one item per line')
        ->default(function ($form) {
            return implode("\n", (array) ($form->model()->responsibilities ?? []));
        });

    $form->textarea('requirements_text', __('Requirements'))
        ->rows(5)
        ->help('Enter one item per line')
        ->default(function ($form) {
            return implode("\n", (array) ($form->model()->requirements ?? []));
        });

    $form->textarea('benefits_text', __('Benefits'))
        ->rows(5)
        ->help('Enter one item per line')
        ->default(function ($form) {
            return implode("\n", (array) ($form->model()->benefits ?? []));
        });

    // ---------- Publishing ----------
    $form->select('status', __('Status'))->options([
        'draft'     => 'Draft',
        'published' => 'Published',
        'closed'    => 'Closed',
    ])->default('draft')->required();
    $form->datetime('posted_at', __('Posted At'))
        ->default(now())
        ->help('When the vacancy should be visible on the site');
    $form->datetime('expires_at', __('Expires At'))
        ->help('Leave blank for no expiry');

    // ---------- Strip virtual fields from the request BEFORE the form processes it ----------
    // OpenAdmin reads from $form->input() / request() when building the update.
    // Removing them from the request here guarantees they never reach the SQL.
    $virtualFields = ['responsibilities_text', 'requirements_text', 'benefits_text'];

    $form->ignore($virtualFields);

    // Also strip them from the global request so OpenAdmin's input() doesn't see them
    request()->request->remove(...$virtualFields);
    foreach ($virtualFields as $field) {
        request()->offsetUnset($field);
    }

    // ---------- Convert textarea content → arrays just before save ----------
    $form->saving(function (Form $form) use ($virtualFields) {
        if (empty($form->slug) && !empty($form->title)) {
            $form->slug = Str::slug($form->title);
        }

        foreach (['responsibilities', 'requirements', 'benefits'] as $field) {
            $text = request()->input($field . '_text');

            if (!empty($text)) {
                $form->$field = array_values(array_filter(
                    array_map('trim', explode("\n", $text))
                ));
            } else {
                $form->$field = [];
            }
        }
    });

    return $form;
}
}