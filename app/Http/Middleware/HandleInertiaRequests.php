<?php

namespace App\Http\Middleware;

use App\Models\ServiceCategory;
use Illuminate\Foundation\Inspiring;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        return array_merge(parent::share($request), [
            'auth' => [
                'user' => $request->user() ? [
                    'id' => $request->user()->id,
                    'name' => $request->user()->name,
                    'email' => $request->user()->email,
                    'roles' => $request->user()->getRoleNames(),
                    'permissions' => $request->user()->getAllPermissions()->pluck('name'),
                ] : null,
            ],

            'recaptcha' => [
    'enabled'  => (bool) config('services.recaptcha.enabled'),
    'site_key' => config('services.recaptcha.site_key'),
],

            'serviceCategories' => fn () => cache()->remember(
                'service_categories.shared',
                now()->addHours(6),
                fn () => ServiceCategory::query()
                    ->where('status', true)
                    ->orderBy('sort_order')
                    ->orderBy('name')
                    ->get(['id', 'slug', 'name', 'description', 'image'])
                    ->map(fn ($c) => [
                        'id'          => $c->id,
                        'slug'        => $c->slug,
                        'name'        => $c->name,
                        'description' => $c->description ?? '',
                        'image_url'   => $c->image
                            ? (str_starts_with($c->image, 'http')
                                ? $c->image
                                : asset('storage/' . $c->image))
                            : null,
                    ])
                    ->toArray()
            ),

            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error'   => fn () => $request->session()->get('error'),
            ],
        ]);

    }
}