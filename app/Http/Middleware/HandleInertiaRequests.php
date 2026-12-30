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
                    'name'        => $user->full_name ?? $user->nickname ?? $user->email,
                    'email'       => $user->email,
                    'roles'       => $user->getRoleNames(),
                    'permissions' => $user->getAllPermissions()->pluck('name'),
                ] : null,
            ],

            /* ─── Service categories (shared nav + homepage) ─── */
            'serviceCategories' => fn () => cache()->remember(
                'service_categories.shared',
                now()->addMinutes(30),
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
                ? Notification::query()
                    ->forUser($user)
                    ->latest()
                    ->take(10)
                    ->get()
                    ->map(fn (Notification $n) => [
                        'id'         => $n->id,
                        'title'      => $n->title,
                        'message'    => $n->body,           // ← was $n->message
                        'type'       => $n->type,
                        'href'       => $n->safeHref(),
                        'created_at' => $n->created_at?->diffForHumans(),
                        'read'       => $n->isRead(),       // ← was $n->isReadBy($user)
                    ])
                    ->values()
                    ->all()
                : [],

            'unreadNotificationsCount' => fn () => $user
                ? Notification::query()->forUser($user)->unread()->count()   // ← fixed
                : 0,

            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error'   => fn () => $request->session()->get('error'),
                'status'  => fn () => $request->session()->get('status'),
            ],
        ]);
    }
}