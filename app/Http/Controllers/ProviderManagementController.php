<?php

namespace App\Http\Controllers;

use App\Models\Notification;
use App\Models\ProviderDocument;
use App\Models\ProviderWallet;
use App\Models\User;
use App\Models\WalletTransaction;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ProviderManagementController extends Controller
{
    public const STATUSES = ['pending', 'approved', 'rejected'];

    /* ════════════════════════════════════════════════
     |  INDEX
     * ════════════════════════════════════════════════ */

    public function index(Request $request): Response
    {
        $search = trim((string) $request->get('search', ''));
        $status = $request->get('status', 'pending');
        $type   = $request->get('type', 'all');

        $query = User::query()
            ->whereHas('providerDocuments')
            ->with(['providerProfile', 'providerWallet'])
            ->withCount([
                'providerDocuments as docs_total',
                'providerDocuments as docs_pending'  => fn ($q) => $q->where('status', 'pending'),
                'providerDocuments as docs_approved' => fn ($q) => $q->where('status', 'approved'),
                'providerDocuments as docs_rejected' => fn ($q) => $q->where('status', 'rejected'),
            ])
            ->with([
                'providerDocuments' => function ($q) use ($type) {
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
            $query->whereHas('providerDocuments', fn ($q) => $q->where('type', $type));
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

        $providers = $query
            ->orderByDesc('updated_at')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (User $u) => $this->serializeUser($u));

        return Inertia::render('ProviderManagement/Index', [
            'providers' => $providers,
            'filters'   => [
                'search' => $search,
                'status' => $status,
                'type'   => $type,
            ],
            'types'    => $this->types(),
            'statuses' => self::STATUSES,
            'kpi'      => [
                'total'    => ProviderDocument::count(),
                'pending'  => ProviderDocument::where('status', 'pending')->count(),
                'approved' => ProviderDocument::where('status', 'approved')->count(),
                'rejected' => ProviderDocument::where('status', 'rejected')->count(),
            ],
        ]);
    }

    /* ════════════════════════════════════════════════
     |  PREVIEW
     * ════════════════════════════════════════════════ */

    public function preview(ProviderDocument $document)
    {
        abort_unless($document->file_path, 404, 'No file on record.');

        $disk = Storage::disk('public')->exists($document->file_path) ? 'public' : 'local';
        abort_unless(Storage::disk($disk)->exists($document->file_path), 404, 'File missing on disk.');

        $path = Storage::disk($disk)->path($document->file_path);

        $mime = null;
        if (function_exists('finfo_open')) {
            $finfo = @finfo_open(FILEINFO_MIME_TYPE);
            if ($finfo) {
                $mime = @finfo_file($finfo, $path) ?: null;
                @finfo_close($finfo);
            }
        }
        if (! $mime && function_exists('mime_content_type')) {
            $mime = @mime_content_type($path) ?: null;
        }
        if (! $mime) {
            $ext = strtolower(pathinfo($path, PATHINFO_EXTENSION));
            $mime = [
                'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg',
                'png' => 'image/png',  'webp' => 'image/webp',
                'gif' => 'image/gif',  'bmp'  => 'image/bmp',
                'svg' => 'image/svg+xml',
                'pdf' => 'application/pdf',
            ][$ext] ?? 'application/octet-stream';
        }

        return response()->file($path, [
            'Content-Type'        => $mime,
            'Content-Disposition' => 'inline; filename="' . basename($document->file_path) . '"',
            'Cache-Control'       => 'private, max-age=3600',
        ]);
    }

    /* ════════════════════════════════════════════════
     |  APPROVE / REJECT — now writes to real DB columns
     * ════════════════════════════════════════════════ */

    public function approve(Request $request, ProviderDocument $document)
    {
        if ($document->status !== 'pending') {
            return back()->withErrors(['error' => 'Only pending documents can be approved.']);
        }

        $document->update([
            'status' => 'approved',
            'notes'  => null,
        ]);

        $user = $document->user;
        if ($user) {
            $this->syncUserStatus($user);
            $this->notify($user, 'Document Approved ✅', "Your {$document->type} document was approved.", 'success');
        }

        return back()->with('success', 'Document approved.');
    }

    public function reject(Request $request, ProviderDocument $document)
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:500'],
        ]);

        if ($document->status !== 'pending') {
            return back()->withErrors(['error' => 'Only pending documents can be rejected.']);
        }

        $document->update([
            'status' => 'rejected',
            'notes'  => $data['reason'],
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
     |  TOGGLES
     * ════════════════════════════════════════════════ */

    public function toggleFeatured(Request $request, User $user)
    {
        $profile = $user->providerProfile;

        if (! $profile) {
            return back()->withErrors(['error' => 'This user has no provider profile.']);
        }

        $profile->update(['is_featured' => ! $profile->is_featured]);

        return back()->with('success', $profile->is_featured
            ? 'Provider marked as featured.'
            : 'Provider removed from featured.');
    }

    public function toggleVerified(Request $request, User $user)
    {
        $profile = $user->providerProfile;

        if (! $profile) {
            return back()->withErrors(['error' => 'This user has no provider profile.']);
        }

        $profile->update(['is_verified_badge' => ! $profile->is_verified_badge]);

        return back()->with('success', $profile->is_verified_badge
            ? 'Verified badge granted.'
            : 'Verified badge removed.');
    }

    /* ════════════════════════════════════════════════
     |  HELPERS
     * ════════════════════════════════════════════════ */

    protected function syncUserStatus(User $user): void
    {
        $pending  = $user->providerDocuments()->where('status', 'pending')->count();
        $rejected = $user->providerDocuments()->where('status', 'rejected')->count();
        $approved = $user->providerDocuments()->where('status', 'approved')->count();
        $total    = $user->providerDocuments()->count();

        $status = $pending > 0 ? 'pending'
                : ($rejected > 0 ? 'rejected'
                : ($approved > 0 ? 'approved' : 'pending'));

        $user->update([
            'identity_status'           => $status,
            'identity_verified_at'      => $status === 'approved' ? now() : null,
            'identity_rejection_reason' => $status !== 'rejected' ? null : $user->identity_rejection_reason,
        ]);

        $profile = $user->providerProfile;
        if ($profile) {
            $allApproved = $total > 0 && $approved === $total && $rejected === 0;

            if ($allApproved && $profile->kyc_status !== 'approved') {
                $profile->update([
                    'kyc_status'           => 'approved',
                    'is_verified_badge'    => true,
                    'verified_at'          => now(),
                    'verified_by'          => Auth::id(),
                    'kyc_rejection_reason' => null,
                ]);

                $this->notify(
                    $user,
                    'Application Approved 🎉',
                    'All your documents were verified. Your account is now approved!',
                    'success',
                );
            }
        }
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
        return ProviderDocument::query()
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

        $wallet = ProviderWallet::where('user_id', $u->id)->first();

        $totalEarned = (float) WalletTransaction::where('user_id', $u->id)
            ->where('role', 'provider')
            ->where('type', 'credit')
            ->sum('amount_etb');

        $totalWithdrawn = (float) WalletTransaction::where('user_id', $u->id)
            ->where('role', 'provider')
            ->where('type', 'debit')
            ->sum('amount_etb');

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
            'is_featured'       => (bool) ($profile->is_featured ?? false),
            'is_verified_badge' => (bool) ($profile->is_verified_badge ?? false),
            'kyc_status'        => $profile->kyc_status ?? 'pending',

            'wallet' => [
                'balance_etb'            => (float) ($wallet->balance_etb ?? 0),
                'pending_withdrawal_etb' => (float) ($wallet->pending_withdrawal_etb ?? 0),
                'total_earned_etb'       => $totalEarned,
                'total_withdrawn_etb'    => $totalWithdrawn,
            ],

            'documents' => $u->relationLoaded('providerDocuments')
                ? $u->providerDocuments->map(fn (ProviderDocument $d) => $this->serializeDoc($d))->values()->all()
                : [],
        ];
    }

    protected function serializeDoc(ProviderDocument $d): array
    {
        $mime = $d->mime_type;
        $size = (int) ($d->size_bytes ?? 0);

        $ext = strtolower(pathinfo((string) $d->file_path, PATHINFO_EXTENSION));
        $imageExts = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'svg'];

        $isImage = str_starts_with($mime, 'image/') || in_array($ext, $imageExts, true);
        $isPdf   = $mime === 'application/pdf' || $ext === 'pdf';

        return [
            'id'            => $d->id,
            'type'          => $d->type,
            'type_label'    => ucwords(str_replace('_', ' ', $d->type)),
            'original_name' => $d->original_name,
            'mime_type'     => $mime,
            'is_image'      => $isImage,
            'is_pdf'        => $isPdf,
            'size_bytes'    => $size,
            'size_human'    => $this->humanSize($size),
            'status'        => $d->status,     // ✅ real DB column
            'notes'         => $d->notes,      // ✅ real DB column
            'created_at'    => $d->created_at?->toIso8601String(),
            'preview_url'   => route('provider-management.preview', $d->id),
        ];
    }
}