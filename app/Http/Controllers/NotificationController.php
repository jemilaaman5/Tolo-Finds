<?php

namespace App\Http\Controllers;

use App\Models\Notification;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    public function index(Request $request): Response
    {
        $user   = $request->user();
        $filter = $request->get('filter', 'all');

        $query = Notification::query()
            ->forUser($user)
            ->latest();

        if ($filter === 'unread') {
            $query->unread();
        }

        if ($filter === 'read') {
            $query->read();
        }

        $notifications = $query->paginate(15)->through(fn (Notification $n) => [
            'id'         => $n->id,
            'title'      => $n->title,
            'message'    => $n->body,
            'type'       => $n->type,
            'href'       => $n->safeHref(),
            'created_at' => $n->created_at?->diffForHumans(),
            'read'       => $n->isRead(),
        ]);

        return Inertia::render('notifications/index', [
            'notifications' => $notifications,
            'filter'        => $filter,
            'unreadCount'   => Notification::forUser($user)->unread()->count(),
        ]);
    }

    public function latest(Request $request)
    {
        $user = $request->user();

        $items = Notification::query()
            ->forUser($user)
            ->latest()
            ->take(10)
            ->get()
            ->map(fn (Notification $n) => [
                'id'         => $n->id,
                'title'      => $n->title,
                'message'    => $n->body,
                'type'       => $n->type,
                'href'       => $n->safeHref(),
                'created_at' => $n->created_at?->diffForHumans(),
                'read'       => $n->isRead(),
            ]);

        return response()->json([
            'notifications' => $items,
            'unreadCount'   => Notification::forUser($user)->unread()->count(),
        ]);
    }

    public function markRead(Request $request, Notification $notification)
    {
        abort_unless($notification->user_id === $request->user()->id, 403);

        $notification->markAsRead();

        return back();
    }

    public function markAllRead(Request $request)
    {
        Notification::query()
            ->forUser($request->user())
            ->unread()
            ->update(['read_at' => now()]);

        return back();
    }

    public function destroy(Request $request, Notification $notification)
    {
        abort_unless($notification->user_id === $request->user()->id, 403);

        $notification->delete();

        return back();
    }
}