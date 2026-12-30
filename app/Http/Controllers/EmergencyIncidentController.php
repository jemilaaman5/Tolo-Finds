<?php

namespace App\Http\Controllers;

use App\Models\EmergencyIncident;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;

class EmergencyIncidentController extends Controller
{
    public const TABS = [
        'open'         => 'Open',
        'investigating'=> 'Investigating',
        'resolved'     => 'Resolved',
        'closed'       => 'Closed',
        'all'          => 'All',
    ];

    /* ════════════════════════════════════════════════
     |  INDEX
     * ════════════════════════════════════════════════ */

    public function index(Request $request)
    {
        $tab    = $request->query('status', 'open');
        $search = trim((string) $request->query('q'));
        $prio   = $request->query('priority');
        $type   = $request->query('type');

        if (! array_key_exists($tab, self::TABS)) {
            $tab = 'open';
        }

        $query = EmergencyIncident::query()
            ->with(['reporter:id,full_name,phone,email']);

        if ($tab !== 'all') {
            $query->where('status', $tab);
        }
        if ($prio) {
            $query->where('priority', $prio);
        }
        if ($type) {
            $query->where('type', $type);
        }
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('summary', 'like', "%{$search}%")
                  ->orWhere('notes', 'like', "%{$search}%")
                  ->orWhere('order_id', 'like', "%{$search}%")
                  ->orWhereHas('reporter', function ($u) use ($search) {
                      $u->where('full_name', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                  });
            });
        }

        $incidents = $query
            ->orderByDesc('created_at')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (EmergencyIncident $i) => $this->serialize($i));

        /* ─── Counts ─── */
        $counts = [
            'open'          => EmergencyIncident::where('status', 'open')->count(),
            'investigating' => EmergencyIncident::where('status', 'investigating')->count(),
            'resolved'      => EmergencyIncident::where('status', 'resolved')->count(),
            'closed'        => EmergencyIncident::where('status', 'closed')->count(),
            'all'           => EmergencyIncident::count(),
        ];

        /* ─── Distinct types ─── */
        $types = EmergencyIncident::query()
            ->select('type')
            ->distinct()
            ->whereNotNull('type')
            ->orderBy('type')
            ->pluck('type')
            ->values();

        return Inertia::render('EmergencyIncidents/Index', [
            'tab'  => $tab,
            'tabs' => collect(self::TABS)->map(fn ($label, $key) => [
                'key'   => $key,
                'label' => $label,
                'count' => $counts[$key] ?? 0,
            ])->values(),

            'stats' => [
                'open'            => $counts['open'],
                'investigating'   => $counts['investigating'],
                'resolved_today'  => EmergencyIncident::where('status', 'resolved')
                    ->whereDate('updated_at', today())
                    ->count(),
                'critical_open'   => EmergencyIncident::where('status', 'open')
                    ->where('priority', 'critical')
                    ->count(),
            ],

            'incidents' => $incidents,
            'types'     => $types,
            'filters'   => [
                'q'        => $search,
                'priority' => $prio,
                'type'     => $type,
            ],
        ]);
    }

    /* ════════════════════════════════════════════════
     |  SHOW
     * ════════════════════════════════════════════════ */

    public function show(string $incident)
    {
        $i = EmergencyIncident::query()
            ->with(['reporter:id,full_name,phone,email'])
            ->findOrFail($incident);

        return Inertia::render('EmergencyIncidents/Show', [
            'incident' => $this->serialize($i),
        ]);
    }

    /* ════════════════════════════════════════════════
     |  ACTIONS
     * ════════════════════════════════════════════════ */

    public function updateStatus(Request $request, EmergencyIncident $incident)
    {
        $data = $request->validate([
            'status' => ['required', 'in:open,investigating,resolved,closed'],
        ]);

        $incident->update(['status' => $data['status']]);

        return back()->with('success', 'Status updated to ' . $data['status'] . '.');
    }

    public function updatePriority(Request $request, EmergencyIncident $incident)
    {
        $data = $request->validate([
            'priority' => ['required', 'in:low,normal,high,critical'],
        ]);

        $incident->update(['priority' => $data['priority']]);

        return back()->with('success', 'Priority set to ' . $data['priority'] . '.');
    }

    public function updateNotes(Request $request, EmergencyIncident $incident)
    {
        $data = $request->validate([
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $incident->update(['notes' => $data['notes']]);

        return back()->with('success', 'Notes saved.');
    }

    public function resolve(EmergencyIncident $incident)
    {
        $incident->update(['status' => 'resolved']);

        return back()->with('success', 'Incident marked as resolved.');
    }

    /* ════════════════════════════════════════════════
     |  SERIALIZER
     * ════════════════════════════════════════════════ */

    protected function serialize(EmergencyIncident $i): array
    {
        return [
            'id'         => $i->id,
            'type'       => $i->type,
            'order_id'   => $i->order_id,
            'status'     => $i->status,
            'priority'   => $i->priority,
            'summary'    => $i->summary,
            'notes'      => $i->notes,
            'created_at' => $i->created_at?->toIso8601String(),
            'updated_at' => $i->updated_at?->toIso8601String(),

            'reporter_name'  => $i->reporter?->full_name,
            'reporter_phone' => $i->reporter?->phone,
            'reporter_email' => $i->reporter?->email,
            'reporter_id'    => $i->reporter_user_id,
        ];
    }
}