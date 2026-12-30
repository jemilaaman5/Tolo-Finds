<?php

namespace App\Http\Controllers;

use App\Models\SupportTicket;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CustomerSupportController extends Controller
{
    public const TABS = [
        'open'     => 'Open',
        'pending'  => 'Pending',
        'resolved' => 'Resolved',
        'closed'   => 'Closed',
        'all'      => 'All',
    ];

    /* ════════════════════════════════════════════════
     |  INDEX
     * ════════════════════════════════════════════════ */

    public function index(Request $request)
    {
        $tab    = $request->query('status', 'open');
        $search = trim((string) $request->query('q'));
        $prio   = $request->query('priority');

        if (! array_key_exists($tab, self::TABS)) {
            $tab = 'open';
        }

        $query = SupportTicket::query()
            ->with([
                'user:id,full_name,phone,email',
                'assignee:id,full_name,email',
            ]);

        $this->applyTab($query, $tab);

        if ($prio) {
            $query->where('priority', $prio);
        }

        if ($search !== '') {
            $needle = $search;
            $query->where(function ($q) use ($needle) {
                $q->where('ticket_no', 'like', "%{$needle}%")
                  ->orWhere('subject', 'like', "%{$needle}%")
                  ->orWhere('body', 'like', "%{$needle}%")
                  ->orWhereHas('user', function ($u) use ($needle) {
                      $u->where('full_name', 'like', "%{$needle}%")
                        ->orWhere('email', 'like', "%{$needle}%")
                        ->orWhere('phone', 'like', "%{$needle}%");
                  });
            });
        }

        $tickets = $query
            ->orderByDesc('created_at')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (SupportTicket $t) => $this->serializeList($t));

        /* ─── Counts ─── */
        $counts = [
            'open'     => SupportTicket::query()->where('status', 'open')->count(),
            'pending'  => SupportTicket::query()->where('status', 'pending')->count(),
            'resolved' => SupportTicket::query()->where('status', 'resolved')->count(),
            'closed'   => SupportTicket::query()->where('status', 'closed')->count(),
            'all'      => SupportTicket::query()->count(),
        ];

        /* ─── Admin users (role = admin OR role = super_admin) ─── */
        $admins = User::query()
            ->whereIn('role', ['admin', 'super_admin', 'super-admin', 'superadmin'])
            ->orderBy('full_name')
            ->get(['id', 'full_name', 'email'])
            ->map(fn ($a) => [
                'id'    => $a->id,
                'name'  => $a->full_name ?: 'Admin',
                'email' => $a->email,
            ]);

        return Inertia::render('CustomerSupport/Index', [
            'tab'  => $tab,
            'tabs' => collect(self::TABS)->map(fn ($label, $key) => [
                'key'   => $key,
                'label' => $label,
                'count' => $counts[$key] ?? 0,
            ])->values(),

            'stats' => [
                'open'        => $counts['open'],
                'pending'     => $counts['pending'],
                'resolved'    => $counts['resolved'],
                'urgent_open' => SupportTicket::query()->where('status', 'open')->where('priority', 'urgent')->count(),
            ],

            'tickets' => $tickets,
            'admins'  => $admins,
            'filters' => [
                'q'        => $search,
                'priority' => $prio,
            ],
        ]);
    }

    /* ════════════════════════════════════════════════
     |  SHOW
     * ════════════════════════════════════════════════ */

    public function show(string $ticket)
    {
        $t = SupportTicket::query()
            ->with(['user', 'assignee:id,full_name,email'])
            ->where('id', $ticket)
            ->orWhere('ticket_no', $ticket)
            ->firstOrFail();

        $admins = User::query()
            ->whereIn('role', ['admin', 'super_admin', 'super-admin', 'superadmin'])
            ->orderBy('full_name')
            ->get(['id', 'full_name', 'email'])
            ->map(fn ($a) => [
                'id'    => $a->id,
                'name'  => $a->full_name ?: 'Admin',
                'email' => $a->email,
            ]);

        return Inertia::render('CustomerSupport/Show', [
            'ticket' => $this->serializeDetail($t),
            'admins' => $admins,
        ]);
    }

    /* ════════════════════════════════════════════════
     |  ACTIONS
     * ════════════════════════════════════════════════ */

    public function reply(Request $request, SupportTicket $ticket)
    {
        $request->validate([
            'body' => ['required', 'string', 'max:5000'],
        ]);

        $ticket->update(['status' => 'pending']);

        return back()->with('success', 'Reply sent. Ticket moved to Pending.');
    }

    public function updateStatus(Request $request, SupportTicket $ticket)
    {
        $data = $request->validate([
            'status' => ['required', 'in:open,pending,resolved,closed'],
        ]);

        $ticket->update(['status' => $data['status']]);

        return back()->with('success', 'Ticket marked as ' . $data['status'] . '.');
    }

    public function updatePriority(Request $request, SupportTicket $ticket)
    {
        $data = $request->validate([
            'priority' => ['required', 'in:low,normal,high,urgent'],
        ]);

        $ticket->update(['priority' => $data['priority']]);

        return back()->with('success', 'Priority updated to ' . $data['priority'] . '.');
    }

    public function assign(Request $request, SupportTicket $ticket)
    {
        $data = $request->validate([
            'assigned_admin_id' => ['nullable', 'integer', 'exists:users,id'],
        ]);

        $ticket->update(['assigned_admin_id' => $data['assigned_admin_id']]);

        return back()->with('success', 'Ticket assignment updated.');
    }

    /* ════════════════════════════════════════════════
     |  HELPERS
     * ════════════════════════════════════════════════ */

    protected function applyTab($query, string $tab): void
    {
        if ($tab !== 'all') {
            $query->where('status', $tab);
        }
    }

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

            'customer_name'  => $t->user?->full_name,
            'customer_email' => $t->user?->email,
            'customer_phone' => $t->user?->phone,

            'assignee_name' => $t->assignee?->full_name,
            'assignee_id'   => $t->assigned_admin_id,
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