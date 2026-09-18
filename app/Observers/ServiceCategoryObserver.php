<?php

namespace App\Observers;

use App\Models\ServiceCategory;
use Illuminate\Support\Facades\Cache;

class ServiceCategoryObserver
{
    /**
     * Clear the shared Inertia cache whenever a category changes.
     */
    private function flush(): void
    {
        Cache::forget('service_categories.shared');
    }

    public function saved(ServiceCategory $category): void
    {
        $this->flush();
    }

    public function deleted(ServiceCategory $category): void
    {
        $this->flush();
    }

    public function restored(ServiceCategory $category): void
    {
        $this->flush();
    }

    public function forceDeleted(ServiceCategory $category): void
    {
        $this->flush();
    }
}