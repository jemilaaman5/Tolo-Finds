<?php

namespace App\Http\Controllers;

use App\Models\CorporateClient;
use App\Models\CustomerDocument;
use App\Models\Notification;
use App\Models\User;
use App\Models\WalletTransaction;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ClientManagementController extends Controller
{
    public const STATUSES = ['pending', 'approved', 'rejected'];

    /* ════════════════════════════════════════════════
     |  INDEX
     * ════════════════════════════════════════════════ */

    public function index(Request $request): Response
    {
        $tab = $request->get('tab', 'individual');
        $search = trim((string) $request->get('search', ''));
        $status = $request->get('status', 'pending');
        $type   = $request->get('type', 'all');

        // -------------------------
        // INDIVIDUAL CLIENTS
        // -------------------------
        $query = User::query()
            ->whereHas('customerDocuments')
            ->with(['providerProfile'])
            ->withCount([
                'customerDocuments as docs_total',
                'customerDocuments as docs_pending'  => fn ($q) => $q->where('status', 'pending'),
                'customerDocuments as docs_approved' => fn ($q) => $q->where('status', 'approved'),
                'customerDocuments as docs_rejected' => fn ($q) => $q->where('status', 'rejected'),
            ])
            ->with([
                'customerDocuments' => function ($q) use ($type) {
                    $q->orderBy('created_at');
                    if ($type !== 'all') {
                        $q->where('type', $type);
                    }
                },
            ]);

        if ($status !== 'all') {
            $query->havingRaw("
                CASE
                    WHEN docs_pending  > 0 THEN 'pending'
                    WHEN docs_rejected > 0 THEN 'rejected'
                    WHEN docs_approved > 0 THEN 'approved'
                    ELSE 'pending'
                END = ?
            ", [$status]);
        }

        if ($type !== 'all') {
            $query->whereHas('customerDocuments', fn ($q) => $q->where('type', $type));
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                  ->orWhere('nickname', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%")
                  ->orWhere('fayda_number', 'like', "%{$search}%");
            });
        }

        $clients = $query
            ->orderByDesc('updated_at')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (User $u) => $this->serializeUser($u));

        // -------------------------
        // CORPORATE CLIENTS
        // -------------------------
        $corpQuery = CorporateClient::query()->with('user', 'reviewer');

        if ($status !== 'all') {
            $corpQuery->where('status', $status);
        }

        if ($search !== '') {
            $corpQuery->where(function ($q) use ($search) {
                $q->where('company_name', 'like', "%{$search}%")
                  ->orWhere('legal_name', 'like', "%{$search}%")
                  ->orWhere('contact_name', 'like', "%{$search}%")
                  ->orWhere('contact_email', 'like', "%{$search}%")
                  ->orWhere('tin_number', 'like', "%{$search}%");
            });
        }

        $corporateClients = $corpQuery
            ->orderByDesc('created_at')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (CorporateClient $c) => $c->toAdminArray());

        return Inertia::render('ClientManagement/Index', [
            'tab'              => $tab,
            'clients'          => $clients,
            'corporateClients' => $corporateClients,
            'filters'          => [
                'search' => $search,
                'status' => $status,
                'type'   => $type,
            ],
            'types'            => $this->types(),
            'statuses'         => self::STATUSES,
            'kpi'              => [
                'total'    => CustomerDocument::count(),
                'pending'  => CustomerDocument::where('status', 'pending')->count(),
                'approved' => CustomerDocument::where('status', 'approved')->count(),
                'rejected' => CustomerDocument::where('status', 'rejected')->count(),
            ],
            'corporateKpi'     => [
                'total'    => CorporateClient::count(),
                'pending'  => CorporateClient::where('status', 'pending')->count(),
                'approved' => CorporateClient::where('status', 'approved')->count(),
                'rejected' => CorporateClient::where('status', 'rejected')->count(),
            ],
        ]);
    }

    /* ════════════════════════════════════════════════
     |  PREVIEW — inline, no download
     * ════════════════════════════════════════════════ */

    public function preview(CustomerDocument $document)
    {
        abort_unless($document->file_path, 404, 'No file on record.');

        $disk = Storage::disk('public')->exists($document->file_path) ? 'public' : 'local';
        abort_unless(Storage::disk($disk)->exists($document->file_path), 404, 'File missing on disk.');

        $path = Storage::disk($disk)->path($document->file_path);

        return response()->file($path, [
            'Content-Disposition' => 'inline; filename="' . basename($document->file_path) . '"',
            'Cache-Control'       => 'private, max-age=3600',
        ]);
    }

    public function previewCorporateDoc(CorporateClient $client, string $type)
    {
        $column = match ($type) {
            'license' => 'license_document',
            'tin'     => 'tin_document',
            'logo'    => 'logo',
            default   => abort(404),
        };

        $filePath = $client->{$column};
        abort_unless($filePath, 404, 'File not found on record.');

        $disk = Storage::disk('public')->exists($filePath) ? 'public' : 'local';
        abort_unless(Storage::disk($disk)->exists($filePath), 404, 'File missing on disk.');

        return response()->file(Storage::disk($disk)->path($filePath), [
            'Content-Disposition' => 'inline; filename="' . basename($filePath) . '"',
            'Cache-Control'       => 'private, max-age=3600',
        ]);
    }

    /* ════════════════════════════════════════════════
     |  APPROVE / REJECT (INDIVIDUAL)
     * ════════════════════════════════════════════════ */

    public function approve(Request $request, CustomerDocument $document)
    {
        if ($document->status !== 'pending') {
            return back()->withErrors(['error' => 'Only pending documents can be approved.']);
        }

        $document->update([
            'status'      => 'approved',
            'notes'       => null,
            'reviewed_at' => now(),
            'reviewed_by' => Auth::id(),
        ]);

        $user = $document->user;
        if ($user) {
            $this->syncUserStatus($user);
            $this->notify($user, 'Document Approved ✅', "Your {$document->type} document was approved.", 'success');
        }

        return back()->with('success', 'Document approved.');
    }

    public function reject(Request $request, CustomerDocument $document)
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:500'],
        ]);

        if ($document->status !== 'pending') {
            return back()->withErrors(['error' => 'Only pending documents can be rejected.']);
        }

        $document->update([
            'status'      => 'rejected',
            'notes'       => $data['reason'],
            'reviewed_at' => now(),
            'reviewed_by' => Auth::id(),
        ]);

        $user = $document->user;
        if ($user) {
            $user->update(['identity_rejection_reason' => $data['reason']]);
            $this->syncUserStatus($user);
            $this->notify($user, 'Document Rejected', "Your {$document->type} document was rejected. Reason: {$data['reason']}", 'warning');
        }

        return back()->with('success', 'Document rejected.');
    }

    /* ════════════════════════════════════════════════
     |  TOGGLES — apply to the user's identity_status
     * ════════════════════════════════════════════════ */

    public function toggleVerified(Request $request, User $user)
    {
        $currentlyVerified = $user->identity_status === 'approved';

        $user->update([
            'identity_status'      => $currentlyVerified ? 'pending' : 'approved',
            'identity_verified_at' => $currentlyVerified ? null : now(),
        ]);

        return back()->with('success', $currentlyVerified
            ? 'Verified status revoked.'
            : 'Verified status granted.');
    }

    /* ════════════════════════════════════════════════
     |  CORPORATE ACTIONS
     * ════════════════════════════════════════════════ */

    public function approveCorporate(CorporateClient $client)
    {
        $client->update([
            'status'           => 'approved',
            'approved_at'      => now(),
            'reviewed_by'      => Auth::id(),
            'rejection_reason' => null,
        ]);

        if ($client->user) {
            $this->notify($client->user, 'Account Approved ✅', "Your corporate account for {$client->company_name} has been approved.", 'success');
        }

        return back()->with('success', 'Corporate client approved.');
    }

    public function rejectCorporate(Request $request, CorporateClient $client)
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:500'],
        ]);

        $client->update([
            'status'           => 'rejected',
            'rejection_reason' => $data['reason'],
            'rejected_at'      => now(),
            'reviewed_by'      => Auth::id(),
        ]);

        if ($client->user) {
            $this->notify($client->user, 'Account Rejected', "Your corporate account application was rejected. Reason: {$data['reason']}", 'warning');
        }

        return back()->with('success', 'Corporate client rejected.');
    }

    /* ════════════════════════════════════════════════
     |  HELPERS
     * ════════════════════════════════════════════════ */

    protected function syncUserStatus(User $user): void
    {
        $pending  = $user->customerDocuments()->where('status', 'pending')->count();
        $rejected = $user->customerDocuments()->where('status', 'rejected')->count();
        $approved = $user->customerDocuments()->where('status', 'approved')->count();
        
        $status = $pending > 0 ? 'pending'
                : ($rejected > 0 ? 'rejected'
                : ($approved > 0 ? 'approved' : 'pending'));

        $user->update([
            'identity_status'           => $status,
            'identity_verified_at'      => $status === 'approved' ? now() : null,
            'identity_rejection_reason' => $status !== 'rejected' ? null : $user->identity_rejection_reason,
        ]);
    }

    protected function notify(User $user, string $title, string $message, string $type = 'info'): void
    {
        try {
            Notification::send([
                'scope'          => 'user',
                'target_user_id' => $user->id,
                'title'          => $title,
                'message'        => $message,
                'type'           => $type,
                'href'           => '/dashboard',
                'user_id'        => Auth::id(),
            ]);
        } catch (\Throwable $e) {
            Log::warning('Notification failed', ['error' => $e->getMessage()]);
        }
    }

    protected function types(): array
    {
        return CustomerDocument::query()
            ->select('type')
            ->distinct()
            ->orderBy('type')
            ->pluck('type')
            ->mapWithKeys(fn ($t) => [$t => ucwords(str_replace('_', ' ', $t))])
            ->all();
    }

    protected function humanSize(?int $bytes): string
    {
        $bytes = (int) ($bytes ?? 0);
        if ($bytes <= 0) {
            return '—';
        }
        $units = ['B', 'KB', 'MB', 'GB'];
        $i = 0;
        $value = (float) $bytes;
        while ($value >= 1024 && $i < count($units) - 1) {
            $value /= 1024;
            $i++;
        }
        return round($value, 2) . ' ' . $units[$i];
    }

    /* ════════════════════════════════════════════════
     |  SERIALIZERS
     * ════════════════════════════════════════════════ */

    protected function serializeUser(User $u): array
    {
        $pending  = $u->docs_pending  ?? 0;
        $rejected = $u->docs_rejected ?? 0;
        $approved = $u->docs_approved ?? 0;

        $derived = $pending > 0 ? 'pending'
                 : ($rejected > 0 ? 'rejected'
                 : ($approved > 0 ? 'approved' : 'pending'));

        $wallet = \App\Models\CustomerWallet::where('user_id', $u->id)->first();

        $totalSpent = (float) WalletTransaction::where('user_id', $u->id)
            ->where('role', 'customer')->where('type', 'debit')->sum('amount_etb');

        $totalTopup = (float) WalletTransaction::where('user_id', $u->id)
            ->where('role', 'customer')->where('type', 'credit')->sum('amount_etb');

        $profile = $u->providerProfile;

        return [
            'id'     => $u->id,
            'role'   => $u->role,
            'status' => $derived,
            'user_name'         => $u->display_name,
            'user_email'        => $u->email,
            'user_phone'        => $u->phone,
            'user_avatar_emoji' => $u->avatar_emoji,
            'id_number'         => $u->fayda_number,
            'city'              => $u->address_city,
            'sub_city'          => $u->address_woreda,
            'docs_total'    => $u->docs_total ?? 0,
            'docs_pending'  => $pending,
            'docs_approved' => $approved,
            'docs_rejected' => $rejected,
            'submitted_at' => $u->updated_at?->toIso8601String(),
            'rating'            => (float) ($profile->rating ?? 0),
            'jobs_completed'    => (int) ($profile->jobs_completed ?? 0),
            'is_verified_badge' => $u->identity_status === 'approved',
            'kyc_status'        => $u->identity_status ?? 'pending',
            'wallet' => [
                'balance_etb'  => (float) ($wallet->balance_etb ?? 0),
                'total_spent'  => $totalSpent,
                'total_topup'  => $totalTopup,
            ],
            'documents' => $u->relationLoaded('customerDocuments')
                ? $u->customerDocuments->map(fn (CustomerDocument $d) => $this->serializeDoc($d))->values()->all()
                : [],
        ];
    }

    protected function serializeDoc(CustomerDocument $d): array
    {
        $mime = $d->mime_type;
        $size = (int) ($d->size_bytes ?? 0);
        $ext = strtolower(pathinfo((string) $d->file_path, PATHINFO_EXTENSION));
        $imageExts = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'svg'];
        $isImage = str_starts_with((string)$mime, 'image/') || in_array($ext, $imageExts, true);
        $isPdf   = $mime === 'application/pdf' || $ext === 'pdf';

        return [
            'id'             => $d->id,
            'type'           => $d->type,
            'type_label'     => ucwords(str_replace('_', ' ', $d->type)),
            'original_name'  => $d->original_name,
            'mime_type'      => $mime,
            'is_image'       => $isImage,
            'is_pdf'         => $isPdf,
            'size_bytes'     => $size,
            'size_human'     => $this->humanSize($size),
            'status'         => $d->status,
            'notes'          => $d->notes,
            'full_name'      => $d->full_name,
            'date_of_birth'  => $d->date_of_birth?->toDateString(),
            'id_number'      => $d->id_number,
            'id_expiry_date' => $d->id_expiry_date?->toDateString(),
            'created_at'     => $d->created_at?->toIso8601String(),
            'reviewed_at'    => $d->reviewed_at?->toIso8601String(),
            'preview_url'    => route('client-management.preview', $d->id),
        ];
    }
}