/**
 * reCAPTCHA v3 on the sign-in, for an installation whose sign-in page is open to the world. Set per
 * environment in the runtime settings (env-config.js): VITE_RECAPTCHA_SITE_KEY, Google's public site
 * key. Unset, nothing is loaded from Google and the sign-in is as it was.
 *
 * The secret key that goes with it belongs in GateKeeper (GATEKEEPER_RECAPTCHA_SECRET), which checks
 * the token with Google before it looks at the password; this key alone would stop nobody, since a
 * bot posts to the API without ever opening the page. Google's badge stays visible, as its terms ask.
 */

/** The action name, which GateKeeper insists on, so a token made for another page is refused. */
export const SIGN_IN_ACTION = 'login';

const runtimeKey = (): string => {
    const injected = typeof window === 'undefined' ? undefined : window.env;
    return String(injected?.VITE_RECAPTCHA_SITE_KEY || import.meta.env.VITE_RECAPTCHA_SITE_KEY || '').trim();
};

export const RECAPTCHA_SITE_KEY = runtimeKey();

let googleScript: Promise<void> | undefined;

/**
 * Google's script draws its badge in a corner of the page and keeps it for the life of this single-page app,
 * so it would follow a signed-in person everywhere. The badge is shown only while the sign-in page is open:
 * that page sets this attribute on body, and a global style hides the badge without it. Google allows hiding
 * the badge where the reCAPTCHA notice line is shown, as the sign-in page does.
 */
export const BADGE_ATTRIBUTE = 'data-recaptcha-badge';

/** Marks the sign-in page as open; the returned function undoes it when the page closes. */
export const showBadgeWhileOpen = (): (() => void) => {
    document.body.setAttribute(BADGE_ATTRIBUTE, 'shown');
    return () => document.body.removeAttribute(BADGE_ATTRIBUTE);
};

const loadGoogle = () =>
    (googleScript ??= new Promise<void>((resolve, reject) => {
        const tag = document.createElement('script');
        tag.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(RECAPTCHA_SITE_KEY)}`;
        tag.async = true;
        tag.onload = () => resolve();
        tag.onerror = () => {
            googleScript = undefined; // so the next try fetches it again
            reject(new Error('reCAPTCHA could not be loaded'));
        };
        document.head.append(tag);
    }));

/**
 * A fresh token for this action, or '' where reCAPTCHA is off here, or Google could not be reached or
 * refused to make one. What an empty token means is GateKeeper's decision, not this page's.
 */
export const recaptchaToken = async (action: string): Promise<string> => {
    if (!RECAPTCHA_SITE_KEY) return '';
    try {
        await loadGoogle();
        return await new Promise<string>((resolve) => {
            window.grecaptcha.ready(() => {
                window.grecaptcha.execute(RECAPTCHA_SITE_KEY, { action }).then(resolve, () => resolve(''));
            });
        });
    } catch {
        return '';
    }
};
