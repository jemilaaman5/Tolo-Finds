<?php

namespace App\Http\Controllers;

use App\Models\Vacancy;
use App\Models\VacancyApplication;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class VacancyController extends Controller
{
    /* ─────────────────────────────────────────────────────────────
       PUBLIC — list open vacancies
    ───────────────────────────────────────────────────────────── */
    public function index()
    {
        $vacancies = Vacancy::query()
            ->published()
            ->orderByDesc('posted_at')
            ->get()
            ->map(fn ($v) => $v->toPublicArray())
            ->all();

        return Inertia::render('vacancy/index', [
            'vacancies' => $vacancies,
        ]);
    }

    /* ─────────────────────────────────────────────────────────────
       PUBLIC — show a single vacancy + related
    ───────────────────────────────────────────────────────────── */
    public function show(Vacancy $vacancy)
    {
        abort_unless($vacancy->isPublished(), 404);

        $related = Vacancy::query()
            ->published()
            ->where('id', '!=', $vacancy->id)
            ->when($vacancy->department, fn ($q) => $q->where('department', $vacancy->department))
            ->orderByDesc('posted_at')
            ->limit(3)
            ->get()
            ->map(fn ($v) => $v->toPublicArray())
            ->all();

        return Inertia::render('vacancy/show', [
            'vacancy' => $vacancy->toDetailArray(),
            'related' => $related,
        ]);
    }

    /* ─────────────────────────────────────────────────────────────
       PUBLIC — application form
    ───────────────────────────────────────────────────────────── */
    public function showApply(Vacancy $vacancy)
    {
        abort_unless($vacancy->isOpen(), 404);

        return Inertia::render('vacancy/apply', [
            'vacancy' => $vacancy->toDetailArray(),
        ]);
    }

    /* ─────────────────────────────────────────────────────────────
       PUBLIC — accept application (no auth required)
    ───────────────────────────────────────────────────────────── */
    public function storeApplication(Request $request, Vacancy $vacancy)
    {
        abort_unless($vacancy->isOpen(), 404);

        $data = $request->validate([
            'full_name'        => ['required', 'string', 'max:120'],
            'email'            => ['required', 'email', 'max:150'],
            'phone'            => ['required', 'string', 'max:30'],
            'location'         => ['nullable', 'string', 'max:120'],
            'current_role'     => ['nullable', 'string', 'max:120'],
            'years_experience' => ['nullable', 'integer', 'min:0', 'max:60'],
            'cover_letter'     => ['nullable', 'string', 'max:5000'],
            'cv'               => ['required', 'file', 'mimes:pdf,doc,docx', 'max:5120'], // 5 MB
            'portfolio_url'    => ['nullable', 'url', 'max:255'],
            'linkedin_url'     => ['nullable', 'url', 'max:255'],
            'consent'          => ['accepted'],
        ]);

        // Store CV securely using your existing 'local' disk
        // This saves to storage/app/private/vacancy-applications/{id}/
        $cvPath = $request->file('cv')->store(
            "vacancy-applications/{$vacancy->id}",
            'local'
        );

        VacancyApplication::create([
            'vacancy_id'       => $vacancy->id,
            'full_name'        => $data['full_name'],
            'email'            => $data['email'],
            'phone'            => $data['phone'],
            'location'         => $data['location'] ?? null,
            'current_role'     => $data['current_role'] ?? null,
            'years_experience' => $data['years_experience'] ?? null,
            'cover_letter'     => $data['cover_letter'] ?? null,
            'cv_path'          => $cvPath,
            'portfolio_url'    => $data['portfolio_url'] ?? null,
            'linkedin_url'     => $data['linkedin_url'] ?? null,
            'status'           => 'new',
            'ip_address'       => $request->ip(),
            'user_agent'       => substr((string) $request->userAgent(), 0, 500),
        ]);

        return redirect()
            ->route('vacancy.apply.success', ['vacancy' => $vacancy->slug])
            ->with('success', 'Application submitted! We\'ll be in touch soon.');
    }

    /* ─────────────────────────────────────────────────────────────
       PUBLIC — success page
    ───────────────────────────────────────────────────────────── */
    public function applySuccess(Vacancy $vacancy)
    {
        return Inertia::render('vacancy/apply-success', [
            'vacancy' => $vacancy->toPublicArray(),
        ]);
    }
}