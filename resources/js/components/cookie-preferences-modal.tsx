import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useCookieConsentStore, ConsentValue } from '@/stores/cookie-consent';

interface ToggleProps {
  label: string;
  description: string;
  value: ConsentValue;
  disabled?: boolean;
  onChange: (v: ConsentValue) => void;
}

function Toggle({ label, description, value, disabled, onChange }: ToggleProps) {
  const on = value === 'granted';
  return (
    <div className="flex items-start justify-between gap-4 py-4 border-b border-tolo-border last:border-b-0">
      <div className="flex-1">
        <div className="font-semibold text-tolo-text text-sm">{label}</div>
        <p className="mt-1 text-xs text-tolo-text-muted leading-relaxed">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(on ? 'denied' : 'granted')}
        className={`relative w-11 h-6 rounded-full transition shrink-0 ${
          on ? 'bg-tolo-green' : 'bg-tolo-border'
        } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
            on ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export default function CookiePreferencesModal() {
  const preferencesOpen = useCookieConsentStore((s) => s.preferencesOpen);
  const closePreferences = useCookieConsentStore((s) => s.closePreferences);
  const consent = useCookieConsentStore((s) => s.consent);
  const savePreferences = useCookieConsentStore((s) => s.savePreferences);

  const [analytics, setAnalytics] = useState<ConsentValue>('denied');
  const [marketing, setMarketing] = useState<ConsentValue>('denied');
  const [preferences, setPreferences] = useState<ConsentValue>('denied');

  useEffect(() => {
    if (preferencesOpen) {
      setAnalytics(consent?.analytics ?? 'denied');
      setMarketing(consent?.marketing ?? 'denied');
      setPreferences(consent?.preferences ?? 'denied');
    }
  }, [preferencesOpen, consent]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePreferences();
    };
    if (preferencesOpen) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [preferencesOpen, closePreferences]);

  if (!preferencesOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={closePreferences}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Cookie preferences"
        className="relative bg-tolo-surface border border-tolo-border rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col"
      >
        <div className="flex items-center justify-between p-5 border-b border-tolo-border">
          <h2 className="font-bold text-tolo-text">Cookie Preferences</h2>
          <button
            type="button"
            onClick={closePreferences}
            aria-label="Close"
            className="w-8 h-8 rounded-lg hover:bg-tolo-bg-soft flex items-center justify-center text-tolo-text-muted"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto">
          <p className="text-sm text-tolo-text-muted mb-4">
            Manage how TOLO Finds uses cookies. Essential cookies are always active because the
            site cannot function without them.
          </p>

          <Toggle
            label="Strictly Necessary"
            description="Required for authentication, security, and core site functionality."
            value="granted"
            disabled
            onChange={() => {}}
          />
          <Toggle
            label="Preferences"
            description="Remember your settings such as theme (light/dark), language, and region."
            value={preferences}
            onChange={setPreferences}
          />
          <Toggle
            label="Analytics"
            description="Help us understand how visitors use TOLO Finds so we can improve the platform."
            value={analytics}
            onChange={setAnalytics}
          />
          <Toggle
            label="Marketing"
            description="Used to show relevant offers and measure the effectiveness of campaigns."
            value={marketing}
            onChange={setMarketing}
          />
        </div>

        <div className="p-5 border-t border-tolo-border flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={() => savePreferences({ analytics, marketing, preferences })}
            className="flex-1 bg-tolo-green hover:bg-tolo-green-dark text-white font-semibold text-sm py-2.5 rounded-lg transition"
          >
            Save Preferences
          </button>
          <button
            type="button"
            onClick={closePreferences}
            className="flex-1 border border-tolo-border hover:bg-tolo-bg-soft text-tolo-text font-semibold text-sm py-2.5 rounded-lg transition"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}