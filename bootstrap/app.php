<?php

use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->encryptCookies(except: ['appearance', 'sidebar_state']);

        $middleware->web(append: [
            HandleAppearance::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);

        // REGISTER MIDDLEWARE ALIASES HERE
        $middleware->alias([
            'role'               => \Spatie\Permission\Middleware\RoleMiddleware::class,
            'permission'         => \Spatie\Permission\Middleware\PermissionMiddleware::class,
            'role_or_permission' => \Spatie\Permission\Middleware\RoleOrPermissionMiddleware::class,
            'has.role'           => \App\Http\Middleware\EnsureUserHasRole::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {

        /* ─── Spatie permission denial — flash a friendly message ─── */
        $exceptions->render(function (
            \Spatie\Permission\Exceptions\UnauthorizedException $e,
            Request $request
        ) {
            if ($request->header('X-Inertia')) {
                return back()->with('error', 'You do not have the required permissions.');
            }

            return back()->with('error', 'You do not have the required permissions.');
        });

        /* ─── Global error handler — branded Inertia pages ─── */
        $exceptions->respond(function (Response $response, \Throwable $e, Request $request) {
            $status = $response->getStatusCode();

            /* In local/testing, keep the default Laravel error pages except 403 —
               this lets you see stack traces while developing. */
            if (app()->environment(['local', 'testing'])) {
                if ($status === 403 && ! $request->header('X-Inertia')) {
                    return back()->with('error', 'You do not have permission to access this resource.');
                }

                return $response;
            }

            /* In production, replace common errors with a branded Inertia page. */
            if (in_array($status, [403, 404, 500, 503], true)) {
                /* Don't intercept API / JSON requests — return the raw response
                   so clients get proper JSON, not HTML. */
                if ($request->expectsJson() && ! $request->header('X-Inertia')) {
                    return $response;
                }

                return Inertia::render('errors/error', [
                    'status' => $status,
                ])
                    ->toResponse($request)
                    ->setStatusCode($status);
            }

            return $response;
        });
    })->create();