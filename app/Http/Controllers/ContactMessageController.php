<?php

namespace App\Http\Controllers;

use App\Models\ContactSubmission;
use App\Mail\ContactReplyMail;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ContactMessageController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->get('search', ''));
        $status = $request->get('status', 'all');
        $sort   = $request->get('sort', 'latest');

        $query = ContactSubmission::query();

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
                'search' => $search,
                'status' => $status,
                'sort'   => $sort,
            ],
            'stats' => [
                'total'   => ContactSubmission::count(),
                'unread'  => ContactSubmission::where('is_read', false)->count(),
                'new'     => ContactSubmission::where('status', 'new')->count(),
                'replied' => ContactSubmission::where('status', 'replied')->count(),
                'spam'    => ContactSubmission::where('status', 'spam')->count(),
            ],
        ]);
    }

    public function show(ContactSubmission $message): Response
    {
        $message->markAsRead();

        return Inertia::render('ContactMessages/Show', [
            'message' => $message->fresh()->toAdminArray(),
        ]);
    }

    /**
     * Update only the status (no priority, no notes).
     */
    public function update(Request $request, ContactSubmission $message)
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['new', 'read', 'replied', 'closed', 'spam'])],
        ]);

        $message->update($data);

        return back()->with('success', 'Message updated successfully.');
    }

    public function reply(Request $request, ContactSubmission $message)
    {
        $data = $request->validate([
            'subject' => ['required', 'string', 'max:255'],
            'body'    => ['required', 'string', 'max:10000'],
        ]);

        try {
            Mail::to($message->email)->send(
                new ContactReplyMail($message, $data['subject'], $data['body'])
            );

            $message->markAsReplied();

            return back()->with('success', 'Reply sent successfully.');
        } catch (\Exception $e) {
            return back()->with('error', 'Failed to send email. Check your mail configuration.');
        }
    }

    public function markSpam(ContactSubmission $message)
    {
        $message->update([
            'status'  => 'spam',
            'is_read' => true,
        ]);

        return back()->with('success', 'Marked as spam.');
    }
}