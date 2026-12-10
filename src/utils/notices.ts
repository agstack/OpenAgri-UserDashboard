import { useSyncExternalStore } from 'react';

/**
 * The notices behind the bell in the top bar: things worth knowing that are not tied to one page. They
 * come from three places: a service that stops answering (useFetch), a new version of the dashboard
 * (AppUpdateNotice) and the connection (watchConnection). Each has a fixed id, so a repeat replaces the
 * earlier notice instead of adding to the list, and a problem removes itself when it is over.
 */
export type NoticeKind = 'problem' | 'hint' | 'update' | 'offline' | 'info';

export interface NoticeAction {
    label: string;
    run: () => void;
}

export interface Notice {
    id: string;
    kind: NoticeKind;
    title: string;
    /** For everyone. */
    text?: string;
    /** The cause and the fix as the service reports it: shown to platform admins only. */
    detail?: string;
    at: number;
    action?: NoticeAction;
    read: boolean;
}

type NewNotice = Omit<Notice, 'at' | 'read'> & { at?: number };

const DISMISSED_KEY = 'oa:notices-dismissed';

const readDismissed = (): Set<string> => {
    try {
        const raw = sessionStorage.getItem(DISMISSED_KEY);
        return new Set(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
        return new Set();
    }
};

const dismissed = readDismissed();
// Problems are never kept dismissed (see dismissNotice); drop any record of one from an earlier version.
for (const id of [...dismissed]) if (id.startsWith('problem:')) dismissed.delete(id);
const saveDismissed = () => {
    try {
        sessionStorage.setItem(DISMISSED_KEY, JSON.stringify([...dismissed]));
    } catch {
        /* storage unavailable */
    }
};

let notices: Notice[] = [];
let snapshot: Notice[] = notices;
const listeners = new Set<() => void>();

const emit = () => {
    snapshot = [...notices];
    listeners.forEach((listener) => listener());
};

/** Adds a notice, or replaces the one with the same id (unread again only if its wording changed). */
export const publishNotice = (notice: NewNotice): void => {
    if (notice.kind !== 'problem' && dismissed.has(notice.id)) return;
    const at = notice.at ?? Date.now();
    const existing = notices.find((n) => n.id === notice.id);
    if (existing) {
        const changed =
            existing.title !== notice.title || existing.text !== notice.text || existing.detail !== notice.detail;
        notices = notices.map((n) =>
            n.id === notice.id ? { ...n, ...notice, at, read: changed ? false : n.read } : n,
        );
    } else {
        notices = [{ ...notice, at, read: false }, ...notices];
    }
    emit();
};

/** The matter is over (a service answers again, the connection is back): the notice goes, and may return later. */
export const removeNotice = (id: string): void => {
    if (dismissed.delete(id)) saveDismissed();
    if (notices.some((n) => n.id === id)) {
        notices = notices.filter((n) => n.id !== id);
        emit();
    }
};

/**
 * Closed by the person. A problem is only hidden: it comes back if the service fails again, because the
 * cards keep pointing at the bell while it lasts. Anything else stays away for the rest of the session,
 * unless the matter ends and starts again.
 */
export const dismissNotice = (id: string): void => {
    const notice = notices.find((n) => n.id === id);
    if (notice && notice.kind !== 'problem') {
        dismissed.add(id);
        saveDismissed();
    }
    notices = notices.filter((n) => n.id !== id);
    emit();
};

export const markAllRead = (): void => {
    if (!notices.some((n) => !n.read)) return;
    notices = notices.map((n) => ({ ...n, read: true }));
    emit();
};

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

export const useNotices = (): Notice[] =>
    useSyncExternalStore(
        subscribe,
        () => snapshot,
        () => snapshot,
    );

// ------------------------------------------------------------------------------------ service problems
const SERVICES: Record<string, { name: string; what: string }> = {
    weather_data: { name: 'Weather service', what: 'Weather forecasts, spray and flight conditions' },
    farmcalendar: { name: 'Farm Calendar', what: 'Farms, parcels, crops, animals and the calendar' },
    pdm: { name: 'Pest and disease service', what: 'Pest risk and degree days' },
    irrigation: { name: 'Irrigation service', what: 'Crop water need and soil moisture' },
    reporting: { name: 'Reporting service', what: 'Reports' },
};
const GATEKEEPER = { name: 'GateKeeper', what: 'Sign-in and the services' };

/** The service a request address belongs to: `proxy/<service>/…`, or the GateKeeper itself. */
export const serviceOfUrl = (url: string): string => {
    const match = url.match(/proxy\/([^/]+)\//);
    return match ? match[1] : 'gatekeeper';
};

/** A request got no answer (status 0) or a server error: one notice per service, until it answers again. */
export const reportServiceProblem = (url: string, status: number, serverMessage?: string): void => {
    if (status === 0 && !navigator.onLine) return; // the offline notice covers this
    const key = serviceOfUrl(url);
    const service = SERVICES[key] ?? GATEKEEPER;
    publishNotice({
        id: `problem:${key}`,
        kind: 'problem',
        title: `${service.name} isn't available`,
        text:
            status === 0
                ? `${service.what} can't be loaded: the server could not be reached.`
                : `${service.what} aren't available right now.`,
        detail: serverMessage ?? (status === 0 ? 'No answer from the server.' : `The service answered HTTP ${status}.`),
    });
};

export const reportServiceOk = (url: string): void => removeNotice(`problem:${serviceOfUrl(url)}`);

// ------------------------------------------------------------------------------------ connection
const OFFLINE_ID = 'offline';

/** Keeps an "offline" notice while there is no connection. Returns the function that stops watching. */
export const watchConnection = (): (() => void) => {
    const update = () => {
        if (navigator.onLine) {
            removeNotice(OFFLINE_ID);
        } else {
            publishNotice({
                id: OFFLINE_ID,
                kind: 'offline',
                title: "You're offline",
                text: 'Showing saved data where available. Changes can be made again once the connection is back.',
            });
        }
    };
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    update();
    return () => {
        window.removeEventListener('online', update);
        window.removeEventListener('offline', update);
    };
};

// ------------------------------------------------------------------------------------ optional settings
/** Good to have, not needed: for the person running the installation (platform admins), shown in amber. */
export const publishSetupHint = (id: string, title: string, text: string): void =>
    publishNotice({ id: `hint:${id}`, kind: 'hint', title, text });
