<?php

namespace App\Http\Controllers;

use App\Models\Vacancy;
use App\Models\VacancyApplication;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class VacancyApplicationController extends Controller
{
    /**
     * Shared query builder for both the UI and the CSV export.
     */
    private function buildQuery(Request $request)
    {
        return VacancyApplication::with([
                'vacancy:id,title',
                'reviewedBy:id,full_name',
            ])
            ->when($request->search, function ($q, $search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('full_name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%");
                });
            })
            ->when($request->status, fn($q, $s) => $q->where('status', $s))
            ->when($request->vacancy_id, fn($q, $id) => $q->where('vacancy_id', $id))
            ->when($request->from_date, fn($q, $d) => $q->whereDate('created_at', '>=', $d))
            ->when($request->to_date, fn($q, $d) => $q->whereDate('created_at', '<=', $d))
            ->orderByDesc('created_at');
    }

    public function index(Request $request)
    {
        $query = $this->buildQuery($request);

        // Stats computed on the filter set WITHOUT the `status` filter applied,
        // so the cards show a meaningful breakdown of everything in scope.
        $statsRequest = $request->duplicate($request->except('status'));
        $statsQuery   = $this->buildQuery($statsRequest);

        $statusCounts = (clone $statsQuery)
            ->reorder()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $stats = [
            'total'       => (int) $statusCounts->sum(),
            'new'         => (int) ($statusCounts['new'] ?? 0),
            'shortlisted' => (int) ($statusCounts['shortlisted'] ?? 0),
            'interviewed' => (int) ($statusCounts['interviewed'] ?? 0),
            'rejected'    => (int) ($statusCounts['rejected'] ?? 0),
            'hired'       => (int) ($statusCounts['hired'] ?? 0),
            'today'       => (int) (clone $statsQuery)->whereDate('created_at', today())->count(),
            'this_week'   => (int) (clone $statsQuery)
                ->whereBetween('created_at', [now()->startOfWeek(), now()->endOfWeek()])
                ->count(),
        ];

        return Inertia::render('VacancyApplications/Index', [
            'mode'         => 'list',
            'applications' => $query->paginate(20)->withQueryString()->through(fn($a) => $a->toAdminArray()),
            'vacancies'    => Vacancy::select('id', 'title')->orderBy('title')->get(),
            'statuses'     => ['new', 'shortlisted', 'interviewed', 'rejected', 'hired'],
            'stats'        => $stats,
            'filters'      => $request->only(['search', 'status', 'vacancy_id', 'from_date', 'to_date']),
        ]);
    }

    public function show($id)
    {
        $application = VacancyApplication::with([
                'vacancy',
                'reviewedBy:id,full_name',
            ])
            ->findOrFail($id);

        return Inertia::render('VacancyApplications/Index', [
            'mode'        => 'show',
            'application' => $application->toAdminArray(),
            'statuses'    => ['new', 'shortlisted', 'interviewed', 'rejected', 'hired'],
        ]);
    }

    public function updateStatus(Request $request, $id)
    {
        $validated = $request->validate([
            'status'      => ['required', 'in:new,shortlisted,interviewed,rejected,hired'],
            'admin_notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $application = VacancyApplication::findOrFail($id);

        $application->update([
            'status'      => $validated['status'],
            'admin_notes' => $validated['admin_notes'] ?? $application->admin_notes,
            'reviewed_by' => Auth::id(),
            'reviewed_at' => now(),
        ]);

        return back()->with('success', 'Application updated successfully.');
    }

    public function viewCv($id): BinaryFileResponse
    {
        $application = VacancyApplication::findOrFail($id);

        $disk = Storage::disk('local');
        if (!$disk->exists($application->cv_path)) {
            $disk = Storage::disk('public');
        }

        if (!$disk->exists($application->cv_path)) {
            abort(404, 'CV file not found on disk.');
        }

        return response()->file($disk->path($application->cv_path));
    }

    public function destroy($id)
    {
        $application = VacancyApplication::findOrFail($id);

        if (Storage::disk('local')->exists($application->cv_path)) {
            Storage::disk('local')->delete($application->cv_path);
        } elseif (Storage::disk('public')->exists($application->cv_path)) {
            Storage::disk('public')->delete($application->cv_path);
        }

        $application->delete();

        return redirect()
            ->route('vacancy-applications.index')
            ->with('success', 'Application deleted successfully.');
    }

    /**
     * Export the filtered applications to CSV.
     */
    public function exportCsv(Request $request)
    {
        $applications = $this->buildQuery($request)->get();

        $filename = 'vacancy-applications-' . now()->format('Y-m-d-His') . '.csv';

        $headers = [
            'Content-Type'        => 'text/csv',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
        ];

        $callback = function () use ($applications) {
            $file = fopen('php://output', 'w');

            fputcsv($file, [
                'ID',
                'Vacancy',
                'Applicant Name',
                'Email',
                'Phone',
                'Location',
                'Current Role',
                'Years Experience',
                'Status',
                'Applied At',
                'Reviewed By',
                'Reviewed At',
            ]);

            foreach ($applications as $app) {
                fputcsv($file, [
                    $app->id,
                    $app->vacancy?->title,
                    $app->full_name,
                    $app->email,
                    $app->phone,
                    $app->location,
                    $app->current_role,
                    $app->years_experience,
                    strtoupper($app->status),
                    $app->created_at?->format('Y-m-d H:i:s'),
                    $app->reviewed_by_user?->full_name,
                    $app->reviewed_at?->format('Y-m-d H:i:s'),
                ]);
            }

            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }
}