/**
 * Whether people can create their own account here. A per-environment runtime setting (env-config.js):
 * VITE_DISABLE_SIGN_UP=true, for an environment whose accounts are handed out, hides "Register for free"
 * on the sign-in page and sends /sign-up to the sign-in page. Unset or anything else keeps sign-up.
 */
export const SIGN_UP_ENABLED =
    String(window.env?.VITE_DISABLE_SIGN_UP || import.meta.env.VITE_DISABLE_SIGN_UP || '')
        .trim()
        .toLowerCase() !== 'true';
