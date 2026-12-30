<?php

namespace App\Http\Controllers;

use App\Services\Admin\AdminCommissionService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ToloRevenueController extends Controller
{
    public function __construct(protected AdminCommissionService $commissions) {}

    public function index(Request $request)
    {
        $period = $request->query('period', 'month');
        $from   = $request->query('from');
        $to     = $request->query('to');
        $search = $request->query('q');

        $data = $this->commissions->pageData($period, $from, $to, $search);

        return Inertia::render('ToloRevenue/Index', [
            'period'    => $period,
            'from'      => $from,
            'to'        => $to,
            'search'    => $search,

            // Everything the service returns
            'totals'    => [
                'total_earnings'    => $data['total_earnings'] ?? 0,
                'deals_closed'      => $data['deals_closed'] ?? 0,
                'average_commission' => $data['average_commission'] ?? 0,
                'growth'            => $data['growth'] ?? 0,
            ],
            'topEarners' => $data['top_earners'] ?? [],
            'targets'    => $data['targets'] ?? [],
            'breakdown'  => $data['breakdown'], // paginator — Inertia serializes it
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $period = $request->query('period', 'month');
        $from   = $request->query('from');
        $to     = $request->query('to');
        $search = $request->query('q');

        $data = $this->commissions->pageData($period, $from, $to, $search);
        $rows = $data['breakdown']->items();

        $filename = 'tolo-commissions-' . now()->format('Ymd-His') . '.csv';

        return response()->streamDownload(function () use ($rows) {
            $out = fopen('php://output', 'w');

            fputcsv($out, [
                'Job ID', 'Customer', 'Provider', 'Service', 'Job Value (ETB)',
                'Commission Rate (%)', 'Commission (ETB)', 'Payout Date', 'Status',
            ]);

            foreach ($rows as $row) {
                fputcsv($out, [
                    $row['order']->id,
                    $row['customer'],
                    $row['provider'],
                    $row['deal_name'],
                    number_format($row['deal_size'], 2, '.', ''),
                    $row['commission_rate'],
                    number_format($row['commission_amount'], 2, '.', ''),
                    $row['payout_date'],
                    $row['status'],
                ]);
            }

            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv']);
    }
}