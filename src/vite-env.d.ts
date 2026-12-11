/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />
interface ImportMetaEnv {
    readonly VITE_API_URL: string;
    /** Optional Mapbox public token (pk.…) for the satellite map background. */
    readonly VITE_MAPBOX_TOKEN?: string;
    /** Optional demo account shown on the sign-in page (both must be set). */
    readonly VITE_DEMO_USERNAME?: string;
    readonly VITE_DEMO_PASSWORD?: string;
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

interface Window {
    // This is the custom object we're adding to the window object at runtime
    // It contains the variables we're dynamically injecting.
    env: {
        VITE_API_URL: string;
        VITE_MAPBOX_TOKEN?: string;
        VITE_DEMO_USERNAME?: string;
        VITE_DEMO_PASSWORD?: string;
        VITE_DISABLE_SIGN_UP?: string;
        VITE_EVALUATION_NOTICE?: string;
        VITE_GA_MEASUREMENT_ID?: string;
    };
}
