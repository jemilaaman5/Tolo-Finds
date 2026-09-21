<?php

namespace App\Admin\Controllers;

use App\Http\Controllers\Controller;
use OpenAdmin\Admin\Admin;
use OpenAdmin\Admin\Widgets\Box;
use OpenAdmin\Admin\Layout\Content;
use OpenAdmin\Admin\Layout\Row;

use App\Models\User;
use App\Models\Provider;
use App\Models\CorporateClient;
use App\Models\CorporateServiceRequest;
use App\Models\ContactSubmission;
use App\Models\Blog;
use App\Models\Service;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Carbon;

class HomeController extends Controller
{
    public function index(Content $content)
    {
        return $content
            ->css_file(Admin::asset('open-admin/css/pages/dashboard.css'))
            ->title('TOLO Finds — Operations Hub')
            ->description('Executive command center & operational workflow monitor.')
            ->row($this->kpiRow())
            ->row($this->analyticsAndRankingRow())
            ->row($this->pendingReviewRow())
            ->row($this->latestRequestsRow())
            ->row($this->engagementRow())
            ->row($this->systemRow());
    }

    /* ═══════════════════════════════════════════════════════════════
       ROW 1 — MODERN METRIC CARDS (KPIs)
       ═══════════════════════════════════════════════════════════════ */

    protected function kpiRow(): Row
    {
        $row = new Row();

        $totalUsers        = User::count();
        $totalProviders    = Provider::count();
        $approvedProviders = Provider::where('status', 'approved')->count();
        $pendingProviders  = Provider::whereIn('status', ['pending', 'under_review'])->count();

        $totalClients      = CorporateClient::count();
        $approvedClients   = CorporateClient::where('status', 'approved')->count();
        $pendingClients    = CorporateClient::whereIn('status', ['pending', 'under_review'])->count();

        $totalRequests     = CorporateServiceRequest::count();
        $openRequests      = CorporateServiceRequest::whereIn('status', ['submitted', 'in_review', 'approved'])->count();

        $row->column(3, $this->kpiCard(
            'Total Users',
            $totalUsers,
            'users',
            '#06b6d4', // Cyan
            admin_url('#'),
            'Registered accounts'
        ));

        $row->column(3, $this->kpiCard(
            'Service Providers',
            $totalProviders,
            'user-tie',
            '#10b981', // Emerald
            admin_url('#'),
            sprintf('Active: %d · Review: %d', $approvedProviders, $pendingProviders)
        ));

        $row->column(3, $this->kpiCard(
            'Corporate Clients',
            $totalClients,
            'building',
            '#8b5cf6', // Violet
            admin_url('#'),
            sprintf('Active: %d · Review: %d', $approvedClients, $pendingClients)
        ));

        $row->column(3, $this->kpiCard(
            'Service Requests',
            $totalRequests,
            'clipboard-list',
            '#f59e0b', // Amber
            admin_url('#'),
            sprintf('Open Pipeline: %d', $openRequests)
        ));

        return $row;
    }

    /* ═══════════════════════════════════════════════════════════════
       ROW 2 — VISUAL ACTIVITY & TOP SERVICES
       ═══════════════════════════════════════════════════════════════ */

    protected function analyticsAndRankingRow(): Row
    {
        $row = new Row();

        $row->column(8, $this->weeklyActivityBox());
        $row->column(4, $this->topServicesBox());

        return $row;
    }

    protected function weeklyActivityBox(): Box
    {
        $labels    = [];
        $providers = [];
        $clients   = [];
        $requests  = [];

        for ($i = 6; $i >= 0; $i--) {
            $day = Carbon::today()->subDays($i);

            $labels[]    = $day->format('D');
            $providers[] = Provider::whereDate('created_at', $day)->count();
            $clients[]   = CorporateClient::whereDate('created_at', $day)->count();
            $requests[]  = CorporateServiceRequest::whereDate('created_at', $day)->count();
        }

        $max = max(1, max(array_merge($providers, $clients, $requests)));

        $html  = '<div style="padding:16px;">';
        $html .= '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;">';
        $html .= '<span style="font-size:12px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:.8px;">7-Day Volume Trend</span>';
        $html .= '<div style="display:flex;gap:14px;font-size:12px;color:#475569;">';
        $html .= '<span style="display:flex;align-items:center;gap:5px;"><span style="width:8px;height:8px;background:#10b981;border-radius:2px;"></span>Providers</span>';
        $html .= '<span style="display:flex;align-items:center;gap:5px;"><span style="width:8px;height:8px;background:#8b5cf6;border-radius:2px;"></span>Clients</span>';
        $html .= '<span style="display:flex;align-items:center;gap:5px;"><span style="width:8px;height:8px;background:#f59e0b;border-radius:2px;"></span>Requests</span>';
        $html .= '</div></div>';

        $html .= '<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px;height:170px;padding:0 8px;">';

        foreach ($labels as $idx => $label) {
            $p = $providers[$idx];
            $c = $clients[$idx];
            $r = $requests[$idx];

            $ph = (int) round(($p / $max) * 130);
            $ch = (int) round(($c / $max) * 130);
            $rh = (int) round(($r / $max) * 130);

            $html .= '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;">';
            $html .= '<div style="display:flex;align-items:flex-end;gap:4px;height:130px;">';
            $html .= '<div title="Providers: '.$p.'" style="width:10px;height:'.$ph.'px;min-height:3px;background:#10b981;border-radius:4px 4px 0 0;"></div>';
            $html .= '<div title="Clients: '.$c.'" style="width:10px;height:'.$ch.'px;min-height:3px;background:#8b5cf6;border-radius:4px 4px 0 0;"></div>';
            $html .= '<div title="Requests: '.$r.'" style="width:10px;height:'.$rh.'px;min-height:3px;background:#f59e0b;border-radius:4px 4px 0 0;"></div>';
            $html .= '</div>';
            $html .= '<div style="font-size:11px;color:#64748b;font-weight:600;">'.$label.'</div>';
            $html .= '</div>';
        }

        $html .= '</div></div>';

        return new Box('Platform Influx Activity', $html);
    }

    protected function topServicesBox(): Box
    {
        try {
            $rows = Service::query()
                ->withCount('providers')
                ->orderByDesc('providers_count')
                ->limit(5)
                ->get(['id', 'title']);
        } catch (\Throwable $e) {
            $rows = Service::query()->orderBy('title')->limit(5)->get(['id', 'title']);
        }

        $html = '<div style="padding:4px 0;"><ul style="list-style:none;padding:0 16px;margin:0;">';
        foreach ($rows as $i => $s) {
            $count = $s->providers_count ?? 0;
            $html .= '<li style="display:flex;justify-content:space-between;align-items:center;padding:11px 0;border-bottom:1px solid #f1f5f9;font-size:13px;">';
            $html .= '<span style="display:flex;align-items:center;gap:10px;overflow:hidden;">';
            $html .= '<span style="display:inline-flex;width:22px;height:22px;align-items:center;justify-content:center;background:#f8fafc;color:#475569;border:1px solid #e2e8f0;border-radius:6px;font-size:11px;font-weight:700;flex-shrink:0;">'.($i + 1).'</span>';
            $html .= '<span style="color:#1e293b;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'.e($s->title).'</span>';
            $html .= '</span>';
            $html .= '<span style="background:#f1f5f9;color:#334155;padding:2px 8px;border-radius:12px;font-weight:600;font-size:11px;flex-shrink:0;">'.$count.' pro\'s</span>';
            $html .= '</li>';
        }
        $html .= '</ul></div>';

        return new Box('Top Demanded Services', $html);
    }

    /* ═══════════════════════════════════════════════════════════════
       ROW 3 — ACTION QUEUES (Pending Approvals)
       ═══════════════════════════════════════════════════════════════ */

    protected function pendingReviewRow(): Row
    {
        $row = new Row();

        $row->column(6, $this->pendingProvidersBox());
        $row->column(6, $this->pendingClientsBox());

        return $row;
    }

    protected function pendingProvidersBox(): Box
    {
        $pending = Provider::query()
            ->with('user:id,name,email')
            ->whereIn('status', ['pending', 'under_review'])
            ->latest()
            ->limit(5)
            ->get();

        if ($pending->isEmpty()) {
            return new Box('Providers Awaiting Approval', '<div style="padding:30px;text-align:center;color:#64748b;font-size:13px;"><i class="fa fa-check-circle" style="color:#10b981;font-size:20px;display:block;margin-bottom:8px;"></i>No pending provider validations.</div>');
        }

        $html  = '<div class="table-responsive"><table class="table table-hover" style="margin:0;font-size:13px;vertical-align:middle;">';
        $html .= '<thead style="background:#f8fafc;color:#475569;"><tr>';
        $html .= '<th style="padding:10px 14px;font-size:11px;text-transform:uppercase;letter-spacing:.5px;">Provider Details</th>';
        $html .= '<th style="padding:10px 14px;font-size:11px;text-transform:uppercase;letter-spacing:.5px;">Specialty</th>';
        $html .= '<th style="padding:10px 14px;font-size:11px;text-transform:uppercase;letter-spacing:.5px;text-align:right;">Action</th>';
        $html .= '</tr></thead><tbody>';

        foreach ($pending as $p) {
            $html .= '<tr>';
            $html .= '<td style="padding:10px 14px;">';
            $html .= '<div style="font-weight:600;color:#1e293b;">'.e(optional($p->user)->name ?? '—').'</div>';
            $html .= '<div style="font-size:11px;color:#64748b;">'.e(optional($p->user)->email).'</div>';
            $html .= '</td>';
            $html .= '<td style="padding:10px 14px;color:#475569;">'.e(optional($p->service)->title ?? '—').'</td>';
            $html .= '<td style="padding:10px 14px;text-align:right;"><a href="'.admin_url('provider-management/'.$p->id).'" class="btn btn-xs btn-default" style="padding:4px 12px;font-size:11px;border-radius:6px;border-color:#cbd5e1;font-weight:600;">Evaluate</a></td>';
            $html .= '</tr>';
        }

        $html .= '</tbody></table></div>';

        return new Box('Providers Awaiting Approval', $html);
    }

    protected function pendingClientsBox(): Box
    {
        $pending = CorporateClient::query()
            ->whereIn('status', ['pending', 'under_review'])
            ->latest()
            ->limit(5)
            ->get();

        if ($pending->isEmpty()) {
            return new Box('Corporate Clients Awaiting Approval', '<div style="padding:30px;text-align:center;color:#64748b;font-size:13px;"><i class="fa fa-check-circle" style="color:#10b981;font-size:20px;display:block;margin-bottom:8px;"></i>No pending client vetting requests.</div>');
        }

        $html  = '<div class="table-responsive"><table class="table table-hover" style="margin:0;font-size:13px;vertical-align:middle;">';
        $html .= '<thead style="background:#f8fafc;color:#475569;"><tr>';
        $html .= '<th style="padding:10px 14px;font-size:11px;text-transform:uppercase;letter-spacing:.5px;">Company</th>';
        $html .= '<th style="padding:10px 14px;font-size:11px;text-transform:uppercase;letter-spacing:.5px;">Contact Info</th>';
        $html .= '<th style="padding:10px 14px;font-size:11px;text-transform:uppercase;letter-spacing:.5px;text-align:right;">Action</th>';
        $html .= '</tr></thead><tbody>';

        foreach ($pending as $c) {
            $html .= '<tr>';
            $html .= '<td style="padding:10px 14px;">';
            $html .= '<div style="font-weight:600;color:#1e293b;">'.e($c->company_name).'</div>';
            $html .= '<div style="font-size:11px;color:#64748b;">TIN: '.e($c->tin_number ?? '—').'</div>';
            $html .= '</td>';
            $html .= '<td style="padding:10px 14px;color:#475569;">';
            $html .= '<div>'.e($c->contact_name).'</div>';
            $html .= '<div style="font-size:11px;color:#64748b;">'.e($c->contact_email).'</div>';
            $html .= '</td>';
            $html .= '<td style="padding:10px 14px;text-align:right;"><a href="'.admin_url('client-management/'.$c->id).'" class="btn btn-xs btn-default" style="padding:4px 12px;font-size:11px;border-radius:6px;border-color:#cbd5e1;font-weight:600;">Evaluate</a></td>';
            $html .= '</tr>';
        }

        $html .= '</tbody></table></div>';

        return new Box('Corporate Clients Awaiting Approval', $html);
    }

    /* ═══════════════════════════════════════════════════════════════
       ROW 4 — PIPELINE & TRANSACTIONS
       ═══════════════════════════════════════════════════════════════ */

    protected function latestRequestsRow(): Row
    {
        $row = new Row();
        $row->column(12, $this->latestRequestsBox());
        return $row;
    }

    protected function latestRequestsBox(): Box
    {
        $requests = CorporateServiceRequest::query()
            ->with(['service:id,title', 'corporateClient:id,company_name,contact_name'])
            ->latest()
            ->limit(6)
            ->get();

        $html  = '<div class="table-responsive"><table class="table table-hover" style="margin:0;font-size:13px;vertical-align:middle;">';
        $html .= '<thead style="background:#f8fafc;color:#475569;"><tr>';
        $html .= '<th style="padding:10px 14px;font-size:11px;text-transform:uppercase;letter-spacing:.5px;">Code</th>';
        $html .= '<th style="padding:10px 14px;font-size:11px;text-transform:uppercase;letter-spacing:.5px;">Corporate Partner</th>';
        $html .= '<th style="padding:10px 14px;font-size:11px;text-transform:uppercase;letter-spacing:.5px;">Service Scope</th>';
        $html .= '<th style="padding:10px 14px;font-size:11px;text-transform:uppercase;letter-spacing:.5px;">Priority</th>';
        $html .= '<th style="padding:10px 14px;font-size:11px;text-transform:uppercase;letter-spacing:.5px;">Status</th>';
        $html .= '</tr></thead><tbody>';

        if ($requests->isEmpty()) {
            $html .= '<tr><td colspan="5" style="padding:30px;text-align:center;color:#64748b;">No corporate service transactions logged yet.</td></tr>';
        }

        $statusStyles = [
            'submitted'   => 'background:#fef3c7;color:#92400e;',
            'in_review'   => 'background:#e0f2fe;color:#0369a1;',
            'approved'    => 'background:#dbeafe;color:#1e40af;',
            'in_progress' => 'background:#ede9fe;color:#5b21b6;',
            'completed'   => 'background:#d1fae5;color:#065f46;',
            'rejected'    => 'background:#fee2e2;color:#991b1b;',
        ];

        foreach ($requests as $r) {
            $badgeStyle = $statusStyles[$r->status] ?? 'background:#f1f5f9;color:#475569;';
            $html .= '<tr>';
            $html .= '<td style="padding:10px 14px;"><code style="font-size:11px;background:#f8fafc;border:1px solid #e2e8f0;padding:2px 6px;border-radius:4px;color:#0f172a;">'.e($r->request_code).'</code></td>';
            $html .= '<td style="padding:10px 14px;font-weight:600;color:#1e293b;">'.e(optional($r->corporateClient)->company_name ?? '—').'</td>';
            $html .= '<td style="padding:10px 14px;color:#475569;">'.e(optional($r->service)->title ?? $r->service_title_snapshot ?? '—').'</td>';
            $html .= '<td style="padding:10px 14px;"><span style="font-size:11px;font-weight:600;text-transform:capitalize;color:#475569;">'.e($r->priority ?? 'normal').'</span></td>';
            $html .= '<td style="padding:10px 14px;"><span style="display:inline-block;padding:3px 9px;font-size:11px;font-weight:600;border-radius:12px;'.$badgeStyle.'">'.ucfirst(str_replace('_',' ',$r->status)).'</span></td>';
            $html .= '</tr>';
        }

        $html .= '</tbody></table></div>';

        return new Box('Active Corporate Service Pipeline', $html);
    }

    /* ═══════════════════════════════════════════════════════════════
       ROW 5 — COMMUNICATIONS & CONTENT SNAPSHOT
       ═══════════════════════════════════════════════════════════════ */

    protected function engagementRow(): Row
    {
        $row = new Row();

        $row->column(6, $this->contactInboxBox());
        $row->column(6, $this->blogSnapshotBox());

        return $row;
    }

    protected function contactInboxBox(): Box
    {
        $messages = ContactSubmission::query()->latest()->limit(5)->get();
        $unread   = ContactSubmission::where('is_read', false)->count();

        $html  = '<div style="padding:10px 16px;background:#f8fafc;border-bottom:1px solid #f1f5f9;font-size:12px;color:#475569;display:flex;align-items:center;justify-content:space-between;">';
        $html .= '<span>Unread Inquiries Inbox</span>';
        $html .= '<span style="background:'.($unread > 0 ? '#ef4444' : '#10b981').';color:#fff;padding:1px 8px;border-radius:10px;font-weight:600;font-size:10px;">'.$unread.' New</span>';
        $html .= '</div>';

        if ($messages->isEmpty()) {
            $html .= '<div style="padding:24px;text-align:center;color:#64748b;font-size:13px;">No inquiries found.</div>';
            return new Box('Customer Support Feed', $html);
        }

        $html .= '<ul style="list-style:none;padding:0;margin:0;">';
        foreach ($messages as $m) {
            $indicator = $m->is_read ? 'background:#cbd5e1;' : 'background:#ef4444;';
            $html .= '<li style="padding:11px 16px;border-bottom:1px solid #f1f5f9;font-size:13px;">';
            $html .= '<div style="display:flex;justify-content:space-between;align-items:center;">';
            $html .= '<span style="display:flex;align-items:center;gap:8px;color:#1e293b;font-weight:600;"><span style="width:6px;height:6px;border-radius:50%;'.$indicator.'display:inline-block;"></span>'.e($m->name).'</span>';
            $html .= '<span style="font-size:11px;color:#64748b;">'.e(optional($m->created_at)->diffForHumans()).'</span>';
            $html .= '</div>';
            $html .= '<div style="color:#64748b;font-size:12px;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">'.e($m->subject ?? $m->message).'</div>';
            $html .= '</li>';
        }
        $html .= '</ul>';

        return new Box('Customer Support Feed', $html);
    }

    protected function blogSnapshotBox(): Box
    {
        $posts = Blog::query()->latest()->limit(5)->get(['id', 'title', 'status', 'views', 'created_at']);

        if ($posts->isEmpty()) {
            return new Box('Blog Publications', '<div style="padding:24px;text-align:center;color:#64748b;font-size:13px;">No publications available.</div>');
        }

        $html = '<ul style="list-style:none;padding:0;margin:0;">';
        foreach ($posts as $b) {
            $statusColors = [
                'published' => 'background:#d1fae5;color:#065f46;',
                'draft'     => 'background:#fef3c7;color:#92400e;',
                'archived'  => 'background:#f1f5f9;color:#475569;',
            ];
            $colorBadge = $statusColors[$b->status] ?? 'background:#f1f5f9;color:#475569;';

            $html .= '<li style="padding:11px 16px;border-bottom:1px solid #f1f5f9;font-size:13px;">';
            $html .= '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">';
            $html .= '<a href="'.admin_url('blog-management/'.$b->id.'/edit').'" style="color:#1e293b;font-weight:600;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">'.e($b->title).'</a>';
            $html .= '<span style="display:inline-block;padding:2px 8px;font-size:10px;font-weight:600;border-radius:10px;flex-shrink:0;'.$colorBadge.'">'.ucfirst($b->status).'</span>';
            $html .= '</div>';
            $html .= '<div style="color:#64748b;font-size:11px;margin-top:3px;">'.number_format($b->views).' views · Published '.e(optional($b->created_at)->diffForHumans()).'</div>';
            $html .= '</li>';
        }
        $html .= '</ul>';

        return new Box('Recent Blog Publications', $html);
    }

    /* ═══════════════════════════════════════════════════════════════
       ROW 6 — SYSTEM MONITOR & HEALTH METRICS (Unlinked / Non-Clickable)
       ═══════════════════════════════════════════════════════════════ */

    protected function systemRow(): Row
    {
        $row = new Row();

        $row->column(4, $this->envBox());
        $row->column(4, $this->dbBox());
        $row->column(4, $this->pieChartBox());

        return $row;
    }

    protected function envBox(): Box
    {
        $items = [
            'App Name'    => config('app.name'),
            'Environment' => app()->environment(),
            'Debug Mode'  => config('app.debug') ? 'ACTIVE' : 'SECURE',
            'Laravel'     => app()->version(),
            'PHP Runtime' => PHP_VERSION,
        ];

        // Explicitly unlinked: cursor-default, no anchor tags, pure static view
        $html = '<ul style="list-style:none;padding:12px 16px;margin:0;font-size:13px;cursor:default;">';
        foreach ($items as $k => $v) {
            $html .= '<li style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #f8fafc;">';
            $html .= '<span style="color:#64748b;">'.e($k).'</span>';
            $html .= '<span style="color:#1e293b;font-weight:600;">'.e($v).'</span>';
            $html .= '</li>';
        }
        $html .= '</ul>';

        return new Box('Environment Parameters', $html);
    }

    protected function dbBox(): Box
    {
        $driver    = DB::connection()->getDriverName();
        $users     = User::count();
        $providers = Provider::count();
        $clients   = CorporateClient::count();
        $requests  = CorporateServiceRequest::count();

        // Explicitly unlinked: cursor-default, no anchor tags, pure static view
        $html  = '<ul style="list-style:none;padding:12px 16px;margin:0;font-size:13px;cursor:default;">';
        $html .= '<li style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #f8fafc;"><span style="color:#64748b;">DB Engine</span><span style="color:#1e293b;font-weight:600;text-transform:uppercase;">'.e($driver).'</span></li>';
        $html .= '<li style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #f8fafc;"><span style="color:#64748b;">User Records</span><span style="color:#1e293b;font-weight:600;">'.number_format($users).'</span></li>';
        $html .= '<li style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #f8fafc;"><span style="color:#64748b;">Provider Profiles</span><span style="color:#1e293b;font-weight:600;">'.number_format($providers).'</span></li>';
        $html .= '<li style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #f8fafc;"><span style="color:#64748b;">Corporate Clients</span><span style="color:#1e293b;font-weight:600;">'.number_format($clients).'</span></li>';
        $html .= '<li style="display:flex;justify-content:space-between;padding:7px 0;"><span style="color:#64748b;">Service Requests</span><span style="color:#1e293b;font-weight:600;">'.number_format($requests).'</span></li>';
        $html .= '</ul>';

        return new Box('Database Analytics', $html);
    }

    protected function pieChartBox(): Box
    {
        $users     = User::count();
        $providers = Provider::count();
        $clients   = CorporateClient::count();
        $requests  = CorporateServiceRequest::count();

        // Explicitly unlinked: cursor-default, no anchor tags, pure static view
        $html = '
        <div style="padding:12px 16px; display:flex; flex-direction:column; align-items:center; cursor:default;">
            <div style="width:100%; height:140px; position:relative;">
                <canvas id="platformPieChart"></canvas>
            </div>
        </div>
        <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
        <script>
            document.addEventListener("DOMContentLoaded", function() {
                const ctx = document.getElementById("platformPieChart");
                if (ctx && !ctx.chartInitialized) {
                    ctx.chartInitialized = true;
                    new Chart(ctx.getContext("2d"), {
                        type: "pie",
                        data: {
                            labels: ["Users", "Providers", "Clients", "Requests"],
                            datasets: [{
                                data: ['.e($users).', '.e($providers).', '.e($clients).', '.e($requests).'],
                                backgroundColor: ["#06b6d4", "#10b981", "#8b5cf6", "#f59e0b"],
                                borderWidth: 1
                            }]
                        },
                        options: {
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: {
                                legend: {
                                    position: "bottom",
                                    labels: { boxWidth: 10, font: { size: 10 } }
                                }
                            }
                        }
                    });
                }
            });
        </script>';

        return new Box('Platform Metrics Share', $html);
    }

    /* ═══════════════════════════════════════════════════════════════
       HELPER — Modernized Card Builder
       ═══════════════════════════════════════════════════════════════ */

    protected function kpiCard(
        string $label,
        $value,
        string $icon,
        string $hexColor,
        string $link,
        string $subtitle = ''
    ): Box {
        $html  = '<div style="padding:16px;color:#ffffff;position:relative;background:'.$hexColor.';border-radius:6px;overflow:hidden;">';
        $html .= '<div style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.8px;opacity:0.9;">'.e($label).'</div>';
        $html .= '<div style="font-size:32px;font-weight:700;line-height:1.15;margin-top:8px;">'.e((string) $value).'</div>';
        if ($subtitle !== '') {
            $html .= '<div style="font-size:11px;margin-top:8px;opacity:0.85;font-weight:500;">'.e($subtitle).'</div>';
        }
        $html .= '<i class="fa fa-'.e($icon).'" style="position:absolute;top:16px;right:16px;font-size:42px;opacity:0.2;"></i>';
        $html .= '<a href="'.e($link).'" style="position:absolute;inset:0;" aria-label="Open '.e($label).'"></a>';
        $html .= '</div>';

        $box = new Box('', $html);
        $box->style('default');

        return $box;
    }
}