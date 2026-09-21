<?php

namespace App\Http\Controllers;

use App\Models\ContactSubmission;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ContactMessageController extends Controller
{
    public function index(Request $request): Response
    {
        $search   = trim((string) $request->get('search', ''));
        $status   = $request->get('status', 'all'); // all | new | read | replied | archived
        $priority = $request->get('priority', 'all'); // all | low | normal | high | urgent
        $sort     = $request->get('sort', 'latest'); // latest | oldest | unread

        $query = ContactSubmission::query()->with('assignedUser:id,name');

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('subject', 'like', "%{$search}%")
                  ->orWhere('message', 'like', "%{$search}%")
                  ->orWhere('company', 'like', "%{$search}%");
            });
        }

        if ($status !== 'all') {
            $query->where('status', $status);
        }

        if ($priority !== 'all') {
            $query->where('priority', $priority);
        }

        match ($sort) {
            'oldest' => $query->oldest(),
            'unread' => $query->where('is_read', false)->latest(),
            default  => $query->latest(),
        };

        $messages = $query->paginate(15)->withQueryString()->through(
            fn (ContactSubmission $c) => $c->toAdminArray()
        );

        return Inertia::render('ContactMessages/Index', [
            'messages' => $messages,
            'filters'  => [
                'search'   => $search,
                'status'   => $status,
                'priority' => $priority,
                'sort'     => $sort,
            ],
            'stats' => [
                'total'    => ContactSubmission::count(),
                'unread'   => ContactSubmission::where('is_read', false)->count(),
                'new'      => ContactSubmission::where('status', 'new')->count(),
                'replied'  => ContactSubmission::where('status', 'replied')->count(),
            ],
        ]);
    }

    public function show(ContactSubmission $message): Response
    {
        // Auto-mark as read when opened
        $message->markAsRead();

        return Inertia::render('ContactMessages/Show', [
            'message' => $message->fresh()->load('assignedUser:id,name')->toAdminArray(),
            'users'   => User::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function update(Request $request, ContactSubmission $message)
    {
        $data = $request->validate([
            'status'      => ['required', Rule::in(['new', 'read', 'replied', 'archived', 'spam'])],
            'priority'    => ['required', Rule::in(['low', 'normal', 'high', 'urgent'])],
            'assigned_to' => ['nullable', 'exists:users,id'],
            'notes'       => ['nullable', 'string', 'max:5000'],
        ]);

        $message->update($data);

        return back()->with('success', 'Message updated successfully.');
    }

    public function markRead(ContactSubmission $message)
    {
        $message->markAsRead();
        return back()->with('success', 'Marked as read.');
    }

    public function markReplied(ContactSubmission $message)
    {
        $message->markAsReplied();
        return back()->with('success', 'Marked as replied.');
    }

    public function markUnread(ContactSubmission $message)
    {
        $message->update([
            'is_read' => false,
            'status'  => $message->status === 'read' ? 'new' : $message->status,
        ]);
        return back()->with('success', 'Marked as unread.');
    }

    public function archive(ContactSubmission $message)
    {
        $message->update(['status' => 'archived']);
        return back()->with('success', 'Message archived.');
    }

    public function destroy(ContactSubmission $message)
    {
        $message->delete();
        return back()->with('success', 'Message deleted.');
    }
}