<?php

namespace App\Http\Controllers;

use App\Services\Admin\AdminDashboardService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AnalyticsController extends Controller
{
    public function __construct(protected AdminDashboardService $dashboard) {}

    public function index(Request $request)
    {
        $period = $request->query('period', 'month');
        $from   = $request->query('from');
        $to     = $request->query('to');

        return Inertia::render('Analytics/Index', [
            'stats'         => $this->dashboard->commissionStats($period, $from, $to),
            'breakdown'     => $this->dashboard->revenueBreakdown(),
            'revenueChart'  => $this->dashboard->revenueChart($period, $from, $to),
            'charts'        => $this->dashboard->charts(),
            'completedJobs' => $this->dashboard->completedJobs(15),
            'recentOrders'  => $this->dashboard->recentOrders(8),
            'feed'          => $this->dashboard->liveFeed(),
            'wallet'        => $this->dashboard->walletSnapshot(),
            'period'        => $period,
            'from'          => $from,
            'to'            => $to,
        ]);
    }
}