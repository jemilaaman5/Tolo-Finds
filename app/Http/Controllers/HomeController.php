<?php

namespace App\Http\Controllers;

use App\Models\Advertisement;
use App\Models\BlogItem;
use App\Models\Partner;
use App\Models\ServiceCategory;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function index(): Response
    {
        $viewerId = auth()->id();

        /* ────── 1. TOP BANNER AD ────── */
        // Highest priority: top_banner tier, then premium, then featured, then standard
        $topAd = Advertisement::query()
            ->active()
            ->forAudience('all')
            ->ordered()
            ->with('user')
            ->first();

        /* ────── 2. FEATURED ADS GRID ────── */
        // Only premium tiers; exclude top ad to avoid duplication
        $featuredAds = Advertisement::query()
            ->active()
            ->forAudience('all')
            ->whereIn('boost_tier', ['top_banner', 'premium', 'featured'])
            ->when($topAd, fn ($q) => $q->where('id', '!=', $topAd->id))
            ->ordered()
            ->with('user')
            ->limit(6)
            ->get()
            ->map(fn (Advertisement $ad) => $ad->toApiPayload($viewerId))
            ->all();

        /* ────── 3. MID CONTENT AD ────── */
        // Different from top ad; prefer standard/premium mix
        $midAd = Advertisement::query()
            ->active()
            ->forAudience('all')
            ->when($topAd, fn ($q) => $q->where('id', '!=', $topAd->id))
            ->ordered()
            ->with('user')
            ->skip(1) // skip the first (that's the top ad)
            ->first();

        /* ────── 4. BOTTOM BANNER AD ────── */
        $bottomAd = Advertisement::query()
            ->active()
            ->forAudience('all')
            ->whereNotIn('id', array_filter([
                $topAd?->id,
                $midAd?->id,
            ]))
            ->ordered()
            ->with('user')
            ->skip(2) // skip first two already used
            ->first();

        return Inertia::render('Welcome', [
            'partners'    => Partner::query()
                ->orderBy('name')
                ->get()
                ->map(fn ($p) => $p->toFrontendArray())
                ->all(),

            'latestBlogs' => BlogItem::query()
                ->latest()
                ->limit(3)
                ->get()
                ->map(fn ($b) => $b->toFrontendArray())
                ->all(),

            'categories'  => ServiceCategory::query()
                ->orderBy('name')
                ->get()
                ->map(fn ($c) => $c->toFrontendArray())
                ->all(),

            // Ads
            'topAd'       => $topAd?->toApiPayload($viewerId),
            'midAd'       => $midAd?->toApiPayload($viewerId),
            'featuredAds' => $featuredAds,
            'bottomAd'    => $bottomAd?->toApiPayload($viewerId),
        ]);
    }

    /**
     * Record an impression (called via fetch from frontend).
     */
    public function impression(Advertisement $advertisement)
    {
        $advertisement->recordImpression();

        return response()->noContent();
    }

    /**
     * Record a click and redirect to advertiser's target.
     */
    public function click(Advertisement $advertisement)
    {
        // Optional: add a `click_count` column later
        // $advertisement->increment('click_count');

        $target = $advertisement->booking_url
            ?? ($advertisement->whatsapp
                ? 'https://wa.me/' . preg_replace('/\D/', '', $advertisement->whatsapp)
                : ($advertisement->phone ? 'tel:' . $advertisement->phone : '/'));

        return redirect()->away($target);
    }
}