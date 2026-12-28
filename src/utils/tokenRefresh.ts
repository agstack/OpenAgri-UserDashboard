import { HttpError, messageFromErrorBody, retryAfterSeconds, sessionRenewalMessage } from './httpError';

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
 * - Only a refusal (400 or 401: the refresh token is expired, revoked or unknown) ends the
 *   session. A busy GateKeeper (429), a failing one (5xx) or no answer at all is not a reason to
 *   sign out: the session is kept and the caller gets an HttpError saying to try again.
 */

export interface SessionTokens {
    access: string;
    refresh?: string;
}

const STORAGE_KEY = 'session';
const LOCK_NAME = 'openagri-token-refresh';
/** Sent on window, with the new tokens as detail, when this tab has renewed the stored session; App applies them. */
export const SESSION_RENEWED_EVENT = 'openagri-session-renewed';
/** Sent on window when GateKeeper refused the refresh token: the session is over, and App signs the person out. */
export const SESSION_ENDED_EVENT = 'openagri-session-ended';

interface StoredSession {
    user?: { token?: string; refresh_token?: string };
    [key: string]: unknown;
}

const readStored = (): StoredSession | null => {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? (JSON.parse(raw) as StoredSession) : null;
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
    // A storage event only reaches the other tabs; this one's signed-in state learns of it here.
    window.dispatchEvent(new CustomEvent<SessionTokens>(SESSION_RENEWED_EVENT, { detail: tokens }));
};

/** Runs `task` while holding a lock shared by all tabs of this site (or directly, if the browser has no Web Locks). */
const withTabLock = async <T>(task: () => Promise<T>): Promise<T> => {
    const locks = (navigator as Navigator & { locks?: LockManager }).locks;
    if (!locks) return task();
    // The result is kept aside rather than returned through request(): the newer browser typings infer its
    // callback's result as a nested promise and refuse the plain return.
    let result!: T;
    await locks.request(LOCK_NAME, async () => {
        result = await task();
    });
    return result;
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
        throw new HttpError(sessionRenewalMessage(0), 0);
    }

    if (!response.ok) {
        // If another tab rotated the refresh token in the meantime, use its tokens.
        const after = storedTokens();
        if (after && after.refresh && after.refresh !== refresh) return after;
        // Refused: the session is over.
        if (response.status === 400 || response.status === 401) return null;
        // Anything else, e.g. busy (429) or failing (5xx): keep the session and say when to try again.
        const serverMessage = messageFromErrorBody(await response.json().catch(() => undefined));
        throw new HttpError(
            sessionRenewalMessage(response.status, retryAfterSeconds(response, serverMessage)),
            response.status,
        );
    }

    const body = (await response.json().catch(() => null)) as { access?: string; refresh?: string } | null;
    // An answer without tokens (e.g. a captive portal's page) did not come from GateKeeper: not a refusal.
    if (!body?.access) throw new HttpError(sessionRenewalMessage(0), 0);
    const next: SessionTokens = { access: body.access, refresh: body.refresh ?? refresh };
    writeStoredTokens(next);
    return next;
};

let inFlight: Promise<SessionTokens | null> | null = null;

/**
 * Renews the access token. Resolves with the new tokens, or null when GateKeeper refuses the
 * refresh token (sign in again). Rejects with an HttpError, and the session stays, when GateKeeper
 * is busy (status 429), failing (its 5xx status) or can't be reached (status 0).
 */
export const refreshSession = (apiUrl: string, current: SessionTokens): Promise<SessionTokens | null> => {
    if (!inFlight) {
        inFlight = withTabLock(() => doRefresh(apiUrl, current)).finally(() => {
            inFlight = null;
        });
    }
    return inFlight;
};
