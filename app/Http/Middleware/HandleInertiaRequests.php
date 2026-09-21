<?php

namespace App\Http\Middleware;

use App\Models\Notification;
use App\Models\ServiceCategory;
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
        $user = $request->user();

        return array_merge(parent::share($request), [
            'auth' => [
                'user' => $user ? [
                    'id'          => $user->id,
                    'name'        => $user->name,
                    'email'       => $user->email,
                    'roles'       => $user->getRoleNames(),
                    'permissions' => $user->getAllPermissions()->pluck('name'),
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

            // 🔔 Notifications — latest 10 + unread count
            'notifications' => fn () => $user
                ? Notification::visibleTo($user)
                    ->latest()
                    ->take(10)
                    ->get()
                    ->map(fn (Notification $n) => [
                        'id'         => $n->id,
                        'title'      => $n->title,
                        'message'    => $n->message,
                        'type'       => $n->type,
                        'href'       => $n->href,
                        'created_at' => $n->created_at
                            ? $n->created_at->diffForHumans()
                            : null,
                        'read'       => $n->isReadBy($user),
                    ])
                    ->values()   // ✅ reindex so JSON is a proper array, not an object
                    ->all()
                : [],

            'unreadNotificationsCount' => fn () => $user
                ? Notification::unreadFor($user)->count()
                : 0,

            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error'   => fn () => $request->session()->get('error'),
            ],
        ]);
    }
}