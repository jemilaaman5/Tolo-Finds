import { useCookieConsentStore } from '@/stores/cookie-consent';

export default function ManageCookiesButton({
  className = '',
}: {
  className?: string;
}) {
  const openPreferences = useCookieConsentStore((s) => s.openPreferences);
  return (
    <button type="button" onClick={openPreferences} className={className}>
      Manage Cookies
    </button>
  );
}