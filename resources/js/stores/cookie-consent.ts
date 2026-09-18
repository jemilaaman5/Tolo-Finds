import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type ConsentValue = 'granted' | 'denied';

export interface ConsentState {
  essential: true;
  analytics: ConsentValue;
  marketing: ConsentValue;
  preferences: ConsentValue;
}

const DEFAULT_STATE: ConsentState = {
  essential: true,
  analytics: 'denied',
  marketing: 'denied',
  preferences: 'denied',
};

interface CookieConsentStore {
  consent: ConsentState | null;
  bannerOpen: boolean;
  preferencesOpen: boolean;

  acceptAll: () => void;
  rejectAll: () => void;
  savePreferences: (partial: Omit<ConsentState, 'essential'>) => void;
  openPreferences: () => void;
  closePreferences: () => void;
  resetConsent: () => void;
}

export const useCookieConsentStore = create<CookieConsentStore>()(
  persist(
    (set, get) => ({
      consent: null,
      bannerOpen: false,
      preferencesOpen: false,

      acceptAll: () => {
        const next: ConsentState = {
          essential: true,
          analytics: 'granted',
          marketing: 'granted',
          preferences: 'granted',
        };
        set({ consent: next, bannerOpen: false, preferencesOpen: false });
        window.dispatchEvent(new CustomEvent('tolo:consent-changed', { detail: next }));
      },

      rejectAll: () => {
        set({ consent: { ...DEFAULT_STATE }, bannerOpen: false, preferencesOpen: false });
        window.dispatchEvent(
          new CustomEvent('tolo:consent-changed', { detail: { ...DEFAULT_STATE } })
        );
      },

      savePreferences: (partial) => {
        const next: ConsentState = { essential: true, ...partial };
        set({ consent: next, bannerOpen: false, preferencesOpen: false });
        window.dispatchEvent(new CustomEvent('tolo:consent-changed', { detail: next }));
      },

      openPreferences: () => set({ preferencesOpen: true }),
      closePreferences: () => set({ preferencesOpen: false }),

      resetConsent: () => {
        set({ consent: null, bannerOpen: true, preferencesOpen: false });
      },
    }),
    {
      name: 'tolo_cookie_consent',
      storage: createJSONStorage(() => localStorage),
      version: 1,
      // Persist only the consent object — banner/modal UI state should not persist
      partialize: (state) => ({ consent: state.consent }),
      // On rehydrate: if no stored consent, open the banner
      onRehydrateStorage: () => (state) => {
        if (state && state.consent === null) {
          state.bannerOpen = true;
        }
      },
    }
  )
);