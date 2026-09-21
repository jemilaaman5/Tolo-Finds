<?php

namespace App\Http\Controllers;

use App\Models\Notification;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    /**
     * Full-page list with filters + pagination.
     */
    public function index(Request $request): Response
    {
        $user   = $request->user();
        $filter = $request->get('filter', 'all'); // all | unread | read

        $query = Notification::query()
            ->visibleTo($user)
            ->with('sender:id,name')          // ✅ removed 'avatar'
            ->latest();

        if ($filter === 'unread') {
            $query->unreadFor($user);
        }

        if ($filter === 'read') {
            $query->whereHas('recipients', fn ($q) => $q
                ->where('user_id', $user->id)
                ->whereNotNull('read_at'));
        }

        $notifications = $query->paginate(15)->through(fn (Notification $n) => [
            'id'         => $n->id,
            'title'      => $n->title,
            'message'    => $n->message,
            'type'       => $n->type,
            'href'       => $n->href,
            'scope'      => $n->scope,
            'created_at' => $n->created_at
                ? $n->created_at->diffForHumans()
                : null,                                       // ✅ null-safe
            'read'       => $n->isReadBy($user),
            'sender'     => $n->sender?->only(['id', 'name']), // ✅ removed 'avatar'
        ]);

        return Inertia::render('notifications/index', [
            'notifications' => $notifications,
            'filter'        => $filter,
            'unreadCount'   => Notification::unreadFor($user)->count(),
        ]);
    }

    /**
     * Latest N notifications — used by the bell dropdown.
     */
    public function latest(Request $request)
    {
        $user = $request->user();

        $items = Notification::query()
            ->visibleTo($user)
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
                    : null,                                   // ✅ null-safe
                'read'       => $n->isReadBy($user),
            ]);

        return response()->json([
            'notifications' => $items,
            'unreadCount'   => Notification::unreadFor($user)->count(),
        ]);
    }

    /**
     * Mark one notification as read.
     */
    public function markRead(Request $request, Notification $notification)
    {
        abort_unless(
            Notification::visibleTo($request->user())->whereKey($notification->id)->exists(),
            403
        );

        $notification->markAsReadFor($request->user());

        return back();
    }

    /**
     * Mark all visible notifications as read.
     */
    public function markAllRead(Request $request)
    {
        $user = $request->user();

        Notification::unreadFor($user)->get()->each(
            fn (Notification $n) => $n->markAsReadFor($user)
        );

        return back();
    }

    /**
     * Remove a notification for the current user only (detach pivot).
     */
    public function destroy(Request $request, Notification $notification)
    {
        abort_unless(
            Notification::visibleTo($request->user())->whereKey($notification->id)->exists(),
            403
        );

        $notification->recipients()->detach($request->user()->id);

        return back();
    }
}