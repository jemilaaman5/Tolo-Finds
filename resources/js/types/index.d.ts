import { InertiaLinkProps } from '@inertiajs/react';
import { LucideIcon } from 'lucide-react';

/* ─────────────────────────────────────────────
 * Auth
 * ───────────────────────────────────────────── */

export interface Auth {
    user: User;
}

/* ─────────────────────────────────────────────
 * Advertisement
 * ───────────────────────────────────────────── */

/* ══════════════════════════════════════════════════════════════
   Advertisement
   ══════════════════════════════════════════════════════════════ */
export interface AdvertisementData {
    id: number;

    // Optional — backend may not always include these
    user_id?: number;
    advertiser_role?: string;
    ad_type?: string;
    title?: string | null;
    category?: string | null;
    description?: string | null;

    // Media
    cover_url?: string | null;
    gallery_urls?: string[];
    video_url?: string | null;
    youtube_id?: string | null;

    // Pricing
    price_type?: string | null;
    price?: number | null;
    price_label?: string | null;

    // Contact
    contact_person?: string | null;
    phone?: string | null;
    whatsapp?: string | null;
    email?: string | null;

    // Location
    region?: string | null;
    city?: string | null;
    sub_city?: string | null;
    address?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    location_label?: string | null;

    // Meta
    duration_days?: number;
    visibility?: string;
    tags?: string[];
    boost_tier?: string | null;
    action_buttons?: string[];
    booking_url?: string | null;
    status?: string;

    // Dates
    starts_at?: string | null;
    ends_at?: string | null;
    created_at?: string | null;
    updated_at?: string | null;

    // Counters
    view_count?: number;
    save_count?: number;
    like_count?: number;
    comment_count?: number;

    // Viewer flags
    is_saved?: boolean;
    is_liked?: boolean;
    is_featured?: boolean;
    advertiser_name?: string | null;

    // Safety net
    [key: string]: unknown;
}
/* ─────────────────────────────────────────────
 * Navigation
 * ───────────────────────────────────────────── */

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface NavItem {
    title: string;
    href: NonNullable<InertiaLinkProps['href']>;
    icon?: LucideIcon | null;
    isActive?: boolean;
}

/* ─────────────────────────────────────────────
 * Service Categories (dynamic from DB)
 * ───────────────────────────────────────────── */

export interface ServiceCategory {
    id: number;
    slug: string;
    name: string;
    description: string;
    image: string | null;      // 👈 full URL, matches toFrontendArray()
    sort_order: number;
    status: boolean;
    featured?: boolean;
}

/* ─────────────────────────────────────────────
 * Services
 * ───────────────────────────────────────────── */
/* ─────────────────────────────────────────────
 * Service (provider_custom_services table)
 * ───────────────────────────────────────────── */

export interface Service {
    id: number;
    slug: string;
    title: string;
    name: string;
    emoji: string | null;
    description: string;
    price: number;
    price_etb: number;
    price_type: 'fixed' | 'hourly' | 'quote' | 'monthly';
    category_id: string | null;
    category_slug: string | null;
    subcategory_id: string | null;
    provider_id: number;
    is_featured: boolean;
    is_active: boolean;
}
/* ─────────────────────────────────────────────
 * Service Categories (dynamic from DB)
 * ───────────────────────────────────────────── */

export interface ServiceCategory {
    id: number;
    parent_id: number | null;
    name: string;
    slug: string;
    icon: string | null;      // FontAwesome class, e.g. "fas fa-concierge-bell"
    emoji: string | null;     // Short string like "🧹"
    description: string;
    sort_order: number;
}
/* ─────────────────────────────────────────────
 * Partner
 * ───────────────────────────────────────────── */

export interface Partner {
    id: number;
    slug: string;
    name: string;
    logo_url: string | null;
    website_url: string | null;
    description: string;
    partnership_type: string;
    is_featured: boolean;
}

/* ─────────────────────────────────────────────
 * Blog
 * ───────────────────────────────────────────── */

export interface BlogCategory {
    id: number;
    slug: string;
    name: string;
    count: number;
}

export interface BlogItem {
    id: number;
    slug: string;
    title: string;
    excerpt: string;
    featured_image: string | null;
    date: string | null;
    read_time: number;
    category: string | null;
    category_slug: string | null;
    views: number;
    is_featured: boolean;
}

export interface BlogDetail extends BlogItem {
    content: string;
    tags: string[];
    author: {
        name: string;
        avatar: string | null;
    } | null;
}

/* ─────────────────────────────────────────────
 * Pagination
 * ───────────────────────────────────────────── */

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    links: { url: string | null; label: string; active: boolean }[];
}

/* ─────────────────────────────────────────────
 * reCAPTCHA
 * ───────────────────────────────────────────── */

export interface RecaptchaConfig {
    enabled: boolean;
    site_key: string | null;
}

declare global {
    interface Window {
        grecaptcha: {
            ready: (cb: () => void) => void;
            execute: (siteKey: string, options: { action: string }) => Promise<string>;
        };
    }
}

/* ─────────────────────────────────────────────
 * Shared Inertia Props
 * ───────────────────────────────────────────── */

export interface SharedData {
    name: string;
    quote: { message: string; author: string };
    auth: Auth;
    sidebarOpen: boolean;

    /** Service categories shared from the backend via HandleInertiaRequests */
    serviceCategories: ServiceCategory[];

    /** Optional flash messages */
    flash?: {
        success?: string;
        error?: string;
    };

    recaptcha?: RecaptchaConfig;

    [key: string]: unknown;
}

/* ─────────────────────────────────────────────
 * User
 * ───────────────────────────────────────────── */

export interface User {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    two_factor_enabled?: boolean;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
}