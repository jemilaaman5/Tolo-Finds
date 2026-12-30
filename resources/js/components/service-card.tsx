import { MessageCircle } from 'lucide-react';

// Props type for a service card.
// Note: We only need the service id now since all display data
// has been removed in favor of a single Play Store redirect.
interface ServiceCardProps {
    service: {
        id: number;
        custom_service_id: string;
        name: string;
        emoji: string | null;
        description: string | null;
        price_label: string;
        category_name: string | null;
        provider: {
            id: number;
            name: string;
            phone: string | null;
            email: string | null;
            avatar_url: string | null;
            avatar_emoji: string | null;
        } | null;
    };
    categorySlug?: string;
}

// Play Store URL for the TOLO Finds app.
const PLAY_STORE_URL =
    'https://play.google.com/store/apps/details?id=com.tolofinds.app&hl=en';

/**
 * ServiceCard
 * Simplified card that no longer lists service or provider details.
 * Its only action is to send the user to the Play Store to install
 * the app and get in touch with the provider there.
 */
export default function ServiceCard({ service }: ServiceCardProps) {
    // The card is only meaningful if a provider exists.
    if (!service.provider) {
        return null;
    }

    return (
        <div className="group flex flex-col items-center justify-center rounded-2xl border border-tolo-border bg-tolo-surface p-6 text-center transition-all hover:-translate-y-0.5 hover:shadow-lg">
            {/* Icon */}
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-tolo-green-light text-tolo-green">
                <MessageCircle size={24} />
            </div>

            {/* Short call-to-action copy */}
            <h3 className="text-lg font-bold text-tolo-text">
                Contact Provider
            </h3>
            <p className="mt-1 text-sm text-tolo-text-muted">
                Get in touch with this provider through the TOLO Finds app.
            </p>

            {/* Single action — redirect to Play Store */}
            <a
                href={PLAY_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-tolo-green py-2.5 text-sm font-semibold text-white transition hover:bg-tolo-green-dark"
            >
                <MessageCircle size={14} /> Get it on Play Storemmmm
            </a>
        </div>
    );
}