import { InertiaLinkProps } from '@inertiajs/react';
import { LucideIcon } from 'lucide-react';

/* ─────────────────────────────────────────────
 * Auth
 * ───────────────────────────────────────────── */

export interface Auth {
    user: User;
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
 * Service Categories (NEW — dynamic from DB)
 * ───────────────────────────────────────────── */

export interface ServiceCategory {
    id: number;
    slug: string;
    name: string;
    description: string;
    image_url: string | null;
    featured?: boolean;
}

export interface Service {
    id: number;
    slug: string;
    title: string;
    description: string;
    featured_image: string | null;
    price: number | null;
    price_type: 'fixed' | 'hourly' | 'quote' | 'monthly';
    features: string[];
    technologies: string[];
    is_featured: boolean;
}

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

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    links: { url: string | null; label: string; active: boolean }[];
}

declare global {
    interface Window {
        grecaptcha: {
            ready: (cb: () => void) => void;
            execute: (siteKey: string, options: { action: string }) => Promise<string>;
        };
    }
}

export interface RecaptchaConfig {
    enabled: boolean;
    site_key: string | null;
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

    /** Optional flash messages if you use them */
    flash?: {
        success?: string;
        error?: string;
    };

    [key: string]: unknown;
        recaptcha?: RecaptchaConfig;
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
    [key: string]: unknown; // This allows for additional properties...
}