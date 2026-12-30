<?php

use Illuminate\Routing\Router;
use App\Admin\Controllers\RoleController;
use App\Admin\Controllers\PermissionController;

Admin::routes();

Route::group([
    'prefix'        => config('admin.route.prefix'),
    'namespace'     => config('admin.route.namespace'),
    'middleware'    => config('admin.route.middleware'),
    'as'            => config('admin.route.prefix') . '.',
], function (Router $router) {

    $router->get('/', 'HomeController@index')->name('home');
        $router->resource('roles', RoleController::class);
$router->resource('permissions', PermissionController::class);
        Route::resource('users', \App\Admin\Controllers\UserController::class);
$router->resource('service-categories', ServiceCategoryController::class);
$router->resource('partners', PartnerController::class);
$router->resource('blogs', BlogController::class);

$router->resource('service-areas', ServiceAreaController::class);
$router->resource('academy-courses', AcademyCourseController::class);
$router->resource('vacancies', VacancyController::class);

});
