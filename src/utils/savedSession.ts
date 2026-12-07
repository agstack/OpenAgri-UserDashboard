import { Session } from '@contexts/SessionContext';

/** Where the signed-in session is kept in this browser. */
export const SESSION_KEY = 'session';

/**
 * The session saved in this browser, or null when there is none or it can't be read. A value that isn't
 * valid JSON (edited by hand, or cut short) means signed out instead of a crash before the first screen;
 * App then removes it from storage.
 */
export const readSavedSession = (): Session | null => {
    try {
        const stored = localStorage.getItem(SESSION_KEY);
        return stored ? (JSON.parse(stored) as Session) : null;
    } catch {
        return null;
    }
};
