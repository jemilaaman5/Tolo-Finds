import SiteLayout from '@/layouts/site-layout';
import { Link } from '@inertiajs/react';
import {
    Home,
    Search,
    LifeBuoy,
    ArrowLeft,
    AlertCircle,
    Ban,
    ServerCrash,
    Wrench,
} from 'lucide-react';

interface Props {
    status: number;
}

const CONFIG: Record<   
    number,
    {
        code: string;
        title: string;
        description: string;
        Icon: typeof AlertCircle; 
        accent: string;
    }
> = {
    403: {
        code: '403',
        title: 'Access denied',
        description:
            "You don't have permission to view this page. If you think this is a mistake, contact our support team.",
        Icon: Ban,
        accent: 'text-red-500 bg-red-50 dark:bg-red-950/40',
    },
    404: {
        code: '404',
        title: 'Page not found',
        description:
            "The page you're looking for has moved, been removed, or never existed. Let's get you back on track.",
        Icon: AlertCircle,
        accent: 'text-tolo-yellow bg-tolo-yellow-light',
    },
    500: {
        code: '500',
        title: 'Something went wrong',
        description:
            'Our servers hit a snag. The team has been notified and is working on it. Please try again in a few minutes.',
        Icon: ServerCrash,
        accent: 'text-red-500 bg-red-50 dark:bg-red-950/40',
    },
    503: {
        code: '503',
        title: 'Under maintenance',
        description:
            "We're upgrading the platform to serve you better. We'll be back shortly — thanks for your patience.",
        Icon: Wrench,
        accent: 'text-blue-500 bg-blue-50 dark:bg-blue-950/40',
    },
};

export default function ErrorPage({ status }: Props) {
    const config = CONFIG[status] ?? CONFIG[404];
    const { Icon } = config;

    return (
        <SiteLayout title={`${config.code} — ${config.title}`}>
            <section className="relative overflow-hidden bg-gradient-to-b from-tolo-green-light/40 to-tolo-bg">
                <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 text-center">
                    <div
                        className={`mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl ${config.accent}`}
                    >
                        <Icon className="h-10 w-10" />
                    </div>

                    <div className="text-6xl sm:text-7xl font-extrabold tracking-tight text-tolo-text/90 mb-3">
                        {config.code}
                    </div>

                    <h1 className="text-2xl sm:text-3xl font-extrabold text-tolo-text">
                        {config.title}
                    </h1>

                    <p className="mt-4 text-tolo-text-muted max-w-xl mx-auto leading-relaxed">
                        {config.description}
                    </p>

                    <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
                        <Link
                            href="/"
                            className="inline-flex items-center justify-center gap-2 bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold px-6 py-3 rounded-xl transition"
                        >
                            <Home className="h-4 w-4" />
                            Back to home
                        </Link>

                        <Link
                            href="/services"
                            className="inline-flex items-center justify-center gap-2 border border-tolo-green text-tolo-green hover:bg-tolo-green hover:text-white font-semibold px-6 py-3 rounded-xl transition"
                        >
                            <Search className="h-4 w-4" />
                            Browse services
                        </Link>

                        <Link
                            href="/contact"
                            className="inline-flex items-center justify-center gap-2 border border-tolo-border text-tolo-text hover:bg-tolo-bg-soft font-semibold px-6 py-3 rounded-xl transition"
                        >
                            <LifeBuoy className="h-4 w-4" />
                            Contact support
                        </Link>
                    </div>

                    <div className="mt-12 border-t border-tolo-border pt-8">
                        <p className="text-xs uppercase tracking-wider text-tolo-text-muted font-semibold mb-3">
                            Popular destinations
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
                            <Link href="/" className="text-tolo-green hover:underline">
                                Home
                            </Link>
                            <Link href="/services" className="text-tolo-green hover:underline">
                                Services
                            </Link>
                            <Link href="/blog" className="text-tolo-green hover:underline">
                                Blog
                            </Link>
                            <Link
                                href="/guides/how-it-works"
                                className="text-tolo-green hover:underline"
                            >
                                How it works
                            </Link>
                            <Link
                                href="/providers/register"
                                className="text-tolo-green hover:underline"
                            >
                                Become a provider
                            </Link>
                            <Link href="/contact" className="text-tolo-green hover:underline">
                                Contact
                            </Link>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => window.history.back()}
                        className="mt-10 inline-flex items-center gap-1.5 text-sm text-tolo-text-muted hover:text-tolo-green transition"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Go back to the previous page
                    </button>
                </div>
            </section>
        </SiteLayout>
    );
}