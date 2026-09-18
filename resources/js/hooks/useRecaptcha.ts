/**
 * reCAPTCHA v3 hook — reads config from <meta> tags rendered by Blade.
 * Bypasses Inertia shared props entirely.
 */

function getMeta(name: string): string | null {
    if (typeof document === 'undefined') return null;
    const el = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
    return el?.content ?? null;
}

export function useRecaptcha() {
    const siteKey  = getMeta('recaptcha-site-key') ?? '';
    const enabled  = getMeta('recaptcha-enabled') === 'true' && siteKey !== '';

    /**
     * Fetches a fresh reCAPTCHA v3 token for the given action.
     * Returns '' if reCAPTCHA is disabled or fails.
     */
    const execute = async (action = 'submit'): Promise<string> => {
        if (!enabled) return '';

        // Wait for grecaptcha to be ready
        await new Promise<void>((resolve) => {
            if (typeof window !== 'undefined' && window.grecaptcha?.ready) {
                window.grecaptcha.ready(() => resolve());
                return;
            }

            const start = Date.now();
            const check = setInterval(() => {
                if (window.grecaptcha?.ready) {
                    clearInterval(check);
                    window.grecaptcha.ready(() => resolve());
                } else if (Date.now() - start > 5000) {
                    clearInterval(check);
                    resolve();
                }
            }, 100);
        });

        if (!window.grecaptcha?.execute) return '';

        try {
            return await window.grecaptcha.execute(siteKey, { action });
        } catch (e) {
            console.error('reCAPTCHA execute failed:', e);
            return '';
        }
    };

    return { enabled, execute };
}