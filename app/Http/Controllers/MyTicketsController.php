<?php

namespace App\Http\Controllers;

use App\Models\SupportTicket;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class MyTicketsController extends Controller
{
    public const TABS = [
        'open'     => 'Open',
        'pending'  => 'In Progress',
        'resolved' => 'Resolved',
        'closed'   => 'Closed',
        'all'      => 'All',
    ];

    /* ════════════════════════════════════════════════
     |  INDEX — my tickets list
     * ════════════════════════════════════════════════ */

    public function index(Request $request)
    {
        $user = Auth::user();

        $tab    = $request->query('status', 'all');
        $search = trim((string) $request->query('q'));

        if (! array_key_exists($tab, self::TABS)) {
            $tab = 'all';
        }

        $query = SupportTicket::query()
            ->where('user_id', $user->id)
            ->with(['assignee:id,full_name']);

        if ($tab !== 'all') {
            $query->where('status', $tab);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('ticket_no', 'like', "%{$search}%")
                  ->orWhere('subject', 'like', "%{$search}%")
                  ->orWhere('body', 'like', "%{$search}%");
            });
        }

        $tickets = $query
            ->orderByDesc('created_at')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (SupportTicket $t) => $this->serializeList($t));

        /* ─── Counts ─── */
        $counts = [
            'open'     => SupportTicket::where('user_id', $user->id)->where('status', 'open')->count(),
            'pending'  => SupportTicket::where('user_id', $user->id)->where('status', 'pending')->count(),
            'resolved' => SupportTicket::where('user_id', $user->id)->where('status', 'resolved')->count(),
            'closed'   => SupportTicket::where('user_id', $user->id)->where('status', 'closed')->count(),
            'all'      => SupportTicket::where('user_id', $user->id)->count(),
        ];

        return Inertia::render('MyTickets/Index', [
            'tab'  => $tab,
            'tabs' => collect(self::TABS)->map(fn ($label, $key) => [
                'key'   => $key,
                'label' => $label,
                'count' => $counts[$key] ?? 0,
            ])->values(),

            'stats' => [
                'open'         => $counts['open'],
                'pending'      => $counts['pending'],
                'resolved'     => $counts['resolved'],
                'total'        => $counts['all'],
            ],

            'tickets' => $tickets,
            'filters' => ['q' => $search],
        ]);
    }

    /* ════════════════════════════════════════════════
     |  CREATE — form
     * ════════════════════════════════════════════════ */

    public function create()
    {
        return Inertia::render('MyTickets/Create', [
            'priorities' => [
                ['value' => 'low',    'label' => 'Low — general question'],
                ['value' => 'normal', 'label' => 'Normal — needs a response soon'],
                ['value' => 'high',   'label' => 'High — affecting my work'],
                ['value' => 'urgent', 'label' => 'Urgent — payment or safety issue'],
            ],
        ]);
    }

    /* ════════════════════════════════════════════════
     |  STORE — create ticket
     * ════════════════════════════════════════════════ */

    public function store(Request $request)
    {
        $data = $request->validate([
            'subject'  => ['required', 'string', 'min:4', 'max:180'],
            'body'     => ['required', 'string', 'min:10', 'max:5000'],
            'priority' => ['required', 'in:low,normal,high,urgent'],
        ]);

        $user = Auth::user();

        $ticket = SupportTicket::create([
            'ticket_no'  => SupportTicket::generateTicketNo(),
            'user_id'    => $user->id,
            'subject'    => $data['subject'],
            'body'       => $data['body'],
            'priority'   => $data['priority'],
            'status'     => 'open',
        ]);

        return redirect()
            ->route('my-tickets.show', $ticket->id)
            ->with('success', 'Ticket created successfully. Our team will respond shortly.');
    }

    /* ════════════════════════════════════════════════
     |  SHOW — single ticket
     * ════════════════════════════════════════════════ */

    public function show(string $ticket)
    {
        $user = Auth::user();

        $t = SupportTicket::query()
            ->where('user_id', $user->id)
            ->where(function ($q) use ($ticket) {
                $q->where('id', $ticket)->orWhere('ticket_no', $ticket);
            })
            ->with(['assignee:id,full_name,email'])
            ->firstOrFail();

        return Inertia::render('MyTickets/Show', [
            'ticket' => $this->serializeDetail($t),
        ]);
    }

    /* ════════════════════════════════════════════════
     |  UPDATE — edit subject/body (only while open)
     * ════════════════════════════════════════════════ */

    public function update(Request $request, SupportTicket $ticket)
    {
        $user = Auth::user();

        abort_unless($ticket->user_id === $user->id, 403);
        abort_unless($ticket->canBeEditedBy($user), 422, 'This ticket can no longer be edited.');

        $data = $request->validate([
            'subject'  => ['required', 'string', 'min:4', 'max:180'],
            'body'     => ['required', 'string', 'min:10', 'max:5000'],
            'priority' => ['required', 'in:low,normal,high,urgent'],
        ]);

        $ticket->update($data);

        return back()->with('success', 'Ticket updated.');
    }

    /* ════════════════════════════════════════════════
     |  DESTROY — withdraw ticket
     * ════════════════════════════════════════════════ */

    public function destroy(SupportTicket $ticket)
    {
        $user = Auth::user();

        abort_unless($ticket->user_id === $user->id, 403);

        $ticket->delete();

        return redirect()
            ->route('my-tickets.index')
            ->with('success', 'Ticket withdrawn.');
    }

    /* ════════════════════════════════════════════════
     |  SERIALIZERS
     * ════════════════════════════════════════════════ */

    protected function serializeList(SupportTicket $t): array
    {
        return [
            'id'         => $t->id,
            'ticket_no'  => $t->ticket_no,
            'subject'    => $t->subject,
            'excerpt'    => $t->body ? mb_substr(strip_tags($t->body), 0, 140) : null,
            'priority'   => $t->priority,
            'status'     => $t->status,
            'created_at' => $t->created_at?->toIso8601String(),
            'updated_at' => $t->updated_at?->toIso8601String(),
            'assignee_name' => $t->assignee?->full_name,
        ];
    }

    protected function serializeDetail(SupportTicket $t): array
    {
        return [
            ...$this->serializeList($t),
            'body' => $t->body,
        ];
    }
}