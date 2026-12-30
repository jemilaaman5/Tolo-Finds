<?php

namespace App\Admin\Controllers;

use App\Models\ServiceArea;
use OpenAdmin\Admin\Controllers\AdminController;
use OpenAdmin\Admin\Form;
use OpenAdmin\Admin\Grid;
use OpenAdmin\Admin\Show;

class ServiceAreaController extends AdminController
{
    protected $title = 'Service Areas';

    protected function grid()
    {
        $grid = new Grid(new ServiceArea());

        $grid->model()->orderBy('city')->orderBy('zone')->orderBy('district');

        $grid->column('id', __('ID'))->sortable();

        $grid->column('city', __('City'))->sortable()->searchable();
        $grid->column('zone', __('Zone'))->sortable()->searchable();
        $grid->column('district', __('District'))->sortable()->searchable();

        $grid->column('center_lat', __('Latitude'))->display(function ($v) {
            return $v !== null ? number_format((float) $v, 6) : '—';
        });

        $grid->column('center_lng', __('Longitude'))->display(function ($v) {
            return $v !== null ? number_format((float) $v, 6) : '—';
        });

        $grid->column('radius_km', __('Radius (km)'))->display(function ($v) {
            return $v !== null ? number_format((float) $v, 2) . ' km' : '—';
        });

        $grid->column('is_active', __('Active'))->switch([
            'on'  => ['value' => 1, 'text' => 'YES', 'color' => 'primary'],
            'off' => ['value' => 0, 'text' => 'NO', 'color' => 'default'],
        ]);

        $grid->column('created_at', __('Created At'))->display(function ($createdAt) {
            return $createdAt ? date('Y-m-d H:i', strtotime($createdAt)) : '—';
        });

        $grid->filter(function ($filter) {
            $filter->disableIdFilter();
            $filter->like('city', __('City'));
            $filter->like('zone', __('Zone'));
            $filter->like('district', __('District'));
            $filter->equal('is_active', __('Active'))->select([
                1 => 'Active',
                0 => 'Inactive',
            ]);
        });

        return $grid;
    }

    protected function detail($id)
    {
        $show = new Show(ServiceArea::findOrFail($id));

        $show->field('id', __('ID'));
        $show->field('city', __('City'));
        $show->field('zone', __('Zone'));
        $show->field('district', __('District'));
        $show->field('center_lat', __('Latitude'));
        $show->field('center_lng', __('Longitude'));
        $show->field('radius_km', __('Radius (km)'));
        $show->field('is_active', __('Active'))->using([0 => 'Inactive', 1 => 'Active']);
        $show->field('created_at', __('Created At'));
        $show->field('updated_at', __('Updated At'));

        return $show;
    }

    protected function form()
    {
        $form = new Form(new ServiceArea());

        $form->text('city', __('City'))
             ->rules('required|max:100');

        $form->text('zone', __('Zone'))
             ->rules('nullable|max:100');

        $form->text('district', __('District'))
             ->rules('nullable|max:100');

        $form->decimal('center_lat', __('Latitude'))
             ->default(9.0320)   // Addis Ababa default
             ->help('Decimal degrees, e.g. 9.032000. Range: -90 to 90.')
             ->rules('nullable|numeric|between:-90,90');

        $form->decimal('center_lng', __('Longitude'))
             ->default(38.7469)  // Addis Ababa default
             ->help('Decimal degrees, e.g. 38.746900. Range: -180 to 180.')
             ->rules('nullable|numeric|between:-180,180');

        $form->decimal('radius_km', __('Radius (km)'))
             ->default(5)
             ->help('Coverage radius in kilometers.')
             ->rules('nullable|numeric|min:0|max:1000');

        $form->switch('is_active', __('Active Status'))
             ->default(1);

        return $form;
    }
}