/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />
interface ImportMetaEnv {
    readonly VITE_API_URL: string;
    /** Optional Mapbox public token (pk.…) for the satellite map background. */
    readonly VITE_MAPBOX_TOKEN?: string;
    /** "true" offers a passwordless demo sign-in on the sign-in page (GateKeeper hands out the session). */
    readonly VITE_DEMO_SIGN_IN?: string;
    /** Optional reCAPTCHA v3 site key: the sign-in then sends Google a token with the password. */
    readonly VITE_RECAPTCHA_SITE_KEY?: string;
    /** "true" hides sign-up (the sign-in page's register link and the /sign-up page). */
    readonly VITE_DISABLE_SIGN_UP?: string;
    /** "true" marks an evaluation service: a notice on the sign-in page and in Help. */
    readonly VITE_EVALUATION_NOTICE?: string;
    /** Optional Google Analytics 4 measurement ID (G-…): visitor statistics after consent. Unset: none. */
    readonly VITE_GA_MEASUREMENT_ID?: string;
    /** The commit this build comes from (from the image build's OPENAGRI_COMMIT), for the version check. */
    readonly VITE_APP_COMMIT?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}

interface Grecaptcha {
    ready(whenReady: () => void): void;
    execute(siteKey: string, options: { action: string }): Promise<string>;
}

interface Window {
    // Google's reCAPTCHA v3, loaded by src/utils/recaptcha.ts only where a site key is set.
    grecaptcha: Grecaptcha;
    // This is the custom object we're adding to the window object at runtime
    // It contains the variables we're dynamically injecting.
    env: {
        VITE_API_URL: string;
        VITE_MAPBOX_TOKEN?: string;
        VITE_DEMO_SIGN_IN?: string;
        VITE_RECAPTCHA_SITE_KEY?: string;
        VITE_DISABLE_SIGN_UP?: string;
        VITE_EVALUATION_NOTICE?: string;
        VITE_GA_MEASUREMENT_ID?: string;
    };
}
