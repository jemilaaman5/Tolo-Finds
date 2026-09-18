import { Link } from '@inertiajs/react';
import { Cookie } from 'lucide-react';
import { useCookieConsentStore } from '@/stores/cookie-consent';

export default function CookieBanner() {
  const bannerOpen = useCookieConsentStore((s) => s.bannerOpen);
  const acceptAll = useCookieConsentStore((s) => s.acceptAll);
  const rejectAll = useCookieConsentStore((s) => s.rejectAll);
  const openPreferences = useCookieConsentStore((s) => s.openPreferences);

  if (!bannerOpen) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie consent"
      className="fixed bottom-4 left-4 right-4 z-[100] sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-md"
    >
      <div className="bg-tolo-surface border border-tolo-border rounded-2xl shadow-2xl p-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-tolo-green-light text-tolo-green flex items-center justify-center shrink-0">
            <Cookie className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-tolo-text text-sm">We value your privacy</h3>
            <p className="mt-1 text-xs text-tolo-text-muted leading-relaxed">
              We use cookies to keep TOLO Finds secure, remember your preferences, and improve
              your experience. Read our{' '}
              <Link href="/legal/cookies" className="text-tolo-green font-semibold underline">
                Cookie Policy
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={acceptAll}
            className="flex-1 bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold text-sm py-2.5 rounded-lg transition"
          >
            Accept All
          </button>
          <button
            type="button"
            onClick={rejectAll}
            className="flex-1 border border-tolo-border hover:bg-tolo-bg-soft text-tolo-text font-semibold text-sm py-2.5 rounded-lg transition"
          >
            Reject Non-Essential
          </button>
          <button
            type="button"
            onClick={openPreferences}
            className="flex-1 text-tolo-green hover:bg-tolo-green-light font-semibold text-sm py-2.5 rounded-lg transition"
          >
            Customize
          </button>
        </div>
      </div>
    </div>
  );
}