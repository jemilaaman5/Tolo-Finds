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

            'serviceCategories' => fn () => cache()->remember(
                'service_categories.shared',
                now()->addHours(6),
                fn () => ServiceCategory::query()
                    ->active()
                    ->ordered()
                    ->get()
                    ->map(fn ($c) => $c->toFrontendArray())
                    ->values()
                    ->all()
            ),

            'recaptcha' => [
                'enabled'  => (bool) config('services.recaptcha.enabled'),
                'site_key' => config('services.recaptcha.site_key'),
            ],

            /* ─── Notifications for the bell dropdown ─── */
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
                        'href'       => $n->safeHref(),
                        'created_at' => $n->created_at
                            ? $n->created_at->diffForHumans()
                            : null,
                        'read'       => $n->isReadBy($user),
                    ])
                    ->values()
                    ->all()
                : [],

            'unreadNotificationsCount' => fn () => $user
                ? Notification::unreadFor($user)->count()
                : 0,

            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error'   => fn () => $request->session()->get('error'),
                'status'  => fn () => $request->session()->get('status'),
            ],
        ]);
    }
}