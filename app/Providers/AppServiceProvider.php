<?php

namespace App\Providers;

use App\Models\ServiceCategory;
use App\Observers\ServiceCategoryObserver;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        ServiceCategory::observe(ServiceCategoryObserver::class);    }
}
