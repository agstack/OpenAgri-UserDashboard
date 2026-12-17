/**
 * The public demo sign-in: a button on the sign-in page that gives a visitor a read-only session
 * without any credentials being typed, shown or kept in this page. Switched on per environment in the
 * runtime settings (env-config.js) with VITE_DEMO_SIGN_IN=true. Unset, the sign-in page says nothing
 * about a demo.
 *
 * The button posts to GateKeeper's `demo-login/`, which signs in as the account named in its
 * GATEKEEPER_DEMO_ACCOUNT setting. That account has to be read-only, and GateKeeper refuses to hand out
 * one that can change anything. Nothing here knows a username or a password: there is none to print,
 * none to read out of the page's code, and so nothing to guess or to lock out.
 */

type RuntimeEnv = Record<string, string | undefined>;

/** Whether this environment offers the demo sign-in. */
export const demoSignInEnabled = (env: RuntimeEnv): boolean =>
    String(env.VITE_DEMO_SIGN_IN ?? '')
        .trim()
        .toLowerCase() === 'true';

/**
 * Whether a link asked to enter as the demo account: /sign-in?demo=1 (also `true` or `yes`), for an
 * invitation or an announcement that should take one click. The link carries nothing but the wish: no
 * name, no password, no token, so it is safe in an e-mail, in a server log and in a link preview.
 */
export const demoSignInRequested = (search: string | URLSearchParams | null | undefined): boolean => {
    if (!search) return false;
    const params = typeof search === 'string' ? new URLSearchParams(search) : search;
    return ['1', 'true', 'yes'].includes((params.get('demo') ?? '').trim().toLowerCase());
};

const runtimeEnv = (): RuntimeEnv => {
    const injected = typeof window === 'undefined' ? undefined : window.env;
    return { VITE_DEMO_SIGN_IN: injected?.VITE_DEMO_SIGN_IN || import.meta.env.VITE_DEMO_SIGN_IN };
};

/** Whether to offer the demo sign-in here. */
export const DEMO_SIGN_IN = demoSignInEnabled(runtimeEnv());
