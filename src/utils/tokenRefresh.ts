import { HttpError, messageForStatus } from "./httpError";

/**
 * One way to renew the sign-in, shared by every part of the app.
 *
 * - Requests that fail together (e.g. the five blocks on Today when the access token expires)
 *   share a single refresh instead of each sending their own.
 * - Open tabs take turns (Web Locks), and a tab first looks at the stored session: if another
 *   tab has already renewed it, those tokens are used and the refresh token is not spent again.
 * - When GateKeeper sends a new refresh token (refresh-token rotation), it is kept. Without
 *   rotation GateKeeper sends only an access token and the existing refresh token stays.
 * - The new tokens are written to storage before the turn ends, so the next tab sees them.
 */

export interface SessionTokens {
    access: string;
    refresh?: string;
}

const STORAGE_KEY = 'session';
const LOCK_NAME = 'openagri-token-refresh';

interface StoredSession {
    user?: { token?: string; refresh_token?: string };
    [key: string]: unknown;
}

const readStored = (): StoredSession | null => {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) as StoredSession : null;
    } catch {
        return null;
    }
};

const storedTokens = (): SessionTokens | null => {
    const user = readStored()?.user;
    return user?.token ? { access: user.token, refresh: user.refresh_token } : null;
};

const writeStoredTokens = (tokens: SessionTokens) => {
    const stored = readStored();
    if (!stored) return; // Signed out meanwhile: do not bring the session back.
    stored.user = { ...stored.user, token: tokens.access, refresh_token: tokens.refresh };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
};

/** Runs `task` while holding a lock shared by all tabs of this site (or directly, if the browser has no Web Locks). */
const withTabLock = <T,>(task: () => Promise<T>): Promise<T> => {
    const locks = (navigator as Navigator & { locks?: LockManager }).locks;
    return locks ? locks.request(LOCK_NAME, task) : task();
};

const doRefresh = async (apiUrl: string, current: SessionTokens): Promise<SessionTokens | null> => {
    // Another tab may have renewed the session while this one waited for its turn.
    const stored = storedTokens();
    if (stored && stored.access !== current.access) return stored;

    const refresh = stored?.refresh ?? current.refresh;
    if (!refresh) return null;

    let response: Response;
    try {
        response = await fetch(apiUrl + 'token/refresh/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh }),
        });
    } catch {
        // No answer (offline, server unreachable): not a reason to sign out.
        throw new HttpError(messageForStatus(0), 0);
    }

    if (!response.ok) {
        // Refused. If another tab rotated the refresh token in the meantime, use its tokens.
        const after = storedTokens();
        if (after && after.refresh && after.refresh !== refresh) return after;
        return null;
    }

    const body = await response.json().catch(() => null) as { access?: string; refresh?: string } | null;
    if (!body?.access) return null;
    const next: SessionTokens = { access: body.access, refresh: body.refresh ?? refresh };
    writeStoredTokens(next);
    return next;
};

let inFlight: Promise<SessionTokens | null> | null = null;

/**
 * Renews the access token. Resolves with the new tokens, or null when the session cannot be
 * renewed (sign in again). Rejects with an HttpError of status 0 when the server can't be reached.
 */
export const refreshSession = (apiUrl: string, current: SessionTokens): Promise<SessionTokens | null> => {
    if (!inFlight) {
        inFlight = withTabLock(() => doRefresh(apiUrl, current)).finally(() => { inFlight = null; });
    }
    return inFlight;
};
