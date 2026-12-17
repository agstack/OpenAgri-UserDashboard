/**
 * The public demo account: a read-only account whose credentials this environment prints on the
 * sign-in page, so a reviewer or a reader of the press release can look around without being given
 * an account of their own. Set per environment in the runtime settings (env-config.js):
 * VITE_DEMO_USERNAME and VITE_DEMO_PASSWORD. Unset, nothing about a demo is shown.
 *
 * Its password is public by design, so the account must be read-only, and GateKeeper must have the
 * name in GATEKEEPER_DEMO_SIGN_IN_NAMES: that leaves out the per-name part of the sign-in lockout,
 * which would otherwise let anyone take the account away from everyone else with a few dozen wrong
 * passwords.
 */

type RuntimeEnv = Record<string, string | undefined>;

export interface DemoAccount {
    username: string;
    password: string;
}

/**
 * The demo account in a set of runtime settings, or null when this environment has none. Both parts
 * have to be there: half a demo account would only produce failed sign-ins.
 */
export const demoAccountIn = (env: RuntimeEnv): DemoAccount | null => {
    const username = String(env.VITE_DEMO_USERNAME ?? '').trim();
    // Not trimmed: a password is used exactly as it is given.
    const password = String(env.VITE_DEMO_PASSWORD ?? '');
    return username !== '' && password !== '' ? { username, password } : null;
};

/**
 * Whether a link asked to enter as the demo account: /sign-in?demo=1 (also `true` or `yes`), for a
 * press release or an invitation that should take one click. The link carries no credentials of its
 * own — a query string ends up in server logs, in `Referer` headers and in link previews — only the
 * wish to use the account this environment has configured.
 */
export const demoSignInRequested = (search: string | URLSearchParams | null | undefined): boolean => {
    if (!search) return false;
    const params = typeof search === 'string' ? new URLSearchParams(search) : search;
    return ['1', 'true', 'yes'].includes((params.get('demo') ?? '').trim().toLowerCase());
};

const runtimeEnv = (): RuntimeEnv => {
    const injected = typeof window === 'undefined' ? undefined : window.env;
    return {
        VITE_DEMO_USERNAME: injected?.VITE_DEMO_USERNAME || import.meta.env.VITE_DEMO_USERNAME,
        VITE_DEMO_PASSWORD: injected?.VITE_DEMO_PASSWORD || import.meta.env.VITE_DEMO_PASSWORD,
    };
};

/** This environment's demo account, or null. */
export const DEMO_ACCOUNT = demoAccountIn(runtimeEnv());
