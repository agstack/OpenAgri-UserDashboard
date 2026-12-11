import { useSyncExternalStore } from 'react';
import { pageWithoutIds } from '@utils/feedback';

/**
 * Visitor statistics with Google Analytics, only where the installation sets VITE_GA_MEASUREMENT_ID (a Google
 * Analytics 4 measurement ID, G-…; a per-environment runtime setting in env-config.js) and only for visitors who
 * accept them. Unset, the default, nothing is shown and nothing is loaded from Google.
 *
 * Google's cookies need the visitor's consent first, so: a banner asks, with Accept and Reject alike; nothing from
 * Google is loaded before Accept, and never after Reject; the choice is kept in this browser for 6 months, then
 * asked again; "Cookie settings" in the footer and the privacy page change it at any time. Withdrawing stops the
 * sending and deletes Google's cookies. What is sent: page addresses without record IDs, query or fragment, the
 * menu's page names, and the referring site's address only; Google signals and ad personalisation are off.
 */

/** How long a choice (accept or reject) is kept before the banner asks again; also the cookies' lifetime. */
export const CHOICE_MONTHS = 6;
export const CHOICE_DAYS = 182;
const CHOICE_MS = CHOICE_DAYS * 24 * 60 * 60 * 1000;

const KEY = 'oa:analytics-choice';

export type AnalyticsChoice = 'yes' | 'no';

/** A valid measurement ID (G- and letters or digits), or '' for anything else: then analytics stays off. */
export const measurementId = (value: unknown): string => {
    const id = String(value ?? '')
        .trim()
        .toUpperCase();
    return /^G-[A-Z0-9]{4,20}$/.test(id) ? id : '';
};

/** This installation's measurement ID; '' (analytics off) unless VITE_GA_MEASUREMENT_ID is set. */
export const MEASUREMENT_ID =
    typeof window === 'undefined'
        ? ''
        : measurementId(window.env?.VITE_GA_MEASUREMENT_ID || import.meta.env.VITE_GA_MEASUREMENT_ID);

export const ANALYTICS_ENABLED = MEASUREMENT_ID !== '';

/** The stored choice if it is still valid at `now` (6 months), otherwise undefined: ask again. */
export const parseChoice = (stored: string | null, now: number): AnalyticsChoice | undefined => {
    if (!stored) return undefined;
    try {
        const { choice, at } = JSON.parse(stored) as { choice?: unknown; at?: unknown };
        if ((choice !== 'yes' && choice !== 'no') || typeof at !== 'number') return undefined;
        if (at > now || now - at > CHOICE_MS) return undefined;
        return choice;
    } catch {
        return undefined;
    }
};

export const choiceRecord = (choice: AnalyticsChoice, now: number): string => JSON.stringify({ choice, at: now });

/** The address sent to Google: this site, the page without record IDs (as :id), no query or fragment. */
export const analyticsLocation = (origin: string, path: string): string =>
    origin + pageWithoutIds(path).split('…').join(':id');

/** Only the referring site (scheme and host), never the page there, which can carry codes or names. */
export const referrerOrigin = (referrer: string): string => {
    try {
        return referrer ? new URL(referrer).origin : '';
    } catch {
        return '';
    }
};

/** The names of Google Analytics' cookies (_ga, _ga_…) in a document.cookie string. */
export const analyticsCookieNames = (cookies: string): string[] =>
    cookies
        .split(';')
        .map((part) => part.split('=')[0].trim())
        .filter((name) => name === '_ga' || name.startsWith('_ga_'));

// ---- In the browser ----

type Gtag = (...args: unknown[]) => void;
type AnalyticsWindow = { dataLayer?: unknown[]; gtag?: Gtag } & Record<string, unknown>;
const analyticsWindow = (): AnalyticsWindow => window as unknown as AnalyticsWindow;

const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());

// Used only when the browser refuses to store the choice: it then holds for this page.
let sessionChoice: AnalyticsChoice | undefined;
// "Cookie settings" opens the banner again, showing the current choice.
let settingsOpen = false;

/** The visitor's current choice in this browser, or undefined (not asked yet, or asked over 6 months ago). */
export const analyticsChoice = (): AnalyticsChoice | undefined => {
    try {
        return parseChoice(localStorage.getItem(KEY), Date.now());
    } catch {
        return undefined;
    }
};

const currentChoice = (): AnalyticsChoice | undefined => analyticsChoice() ?? sessionChoice;

/** Deletes Google Analytics' cookies for this site (they are set for this host only). */
export const removeAnalyticsCookies = (): void => {
    analyticsCookieNames(document.cookie).forEach((name) => {
        document.cookie = `${name}=; Max-Age=0; path=/`;
        document.cookie = `${name}=; Max-Age=0; path=/; domain=${window.location.hostname}`;
    });
};

/** Loads Google's script and sets it up, once; after a withdrawal and a new Accept, only resumes sending. */
const startGoogleAnalytics = (id: string): void => {
    const w = analyticsWindow();
    w[`ga-disable-${id}`] = false;
    if (w.gtag) return;
    w.dataLayer = w.dataLayer || [];
    w.gtag = function gtag() {
        // Google's script reads the arguments object itself, not an array.
        // eslint-disable-next-line prefer-rest-params
        w.dataLayer!.push(arguments);
    };
    w.gtag('js', new Date());
    w.gtag('config', id, {
        send_page_view: false,
        page_location: analyticsLocation(window.location.origin, window.location.pathname),
        page_referrer: referrerOrigin(document.referrer),
        cookie_domain: 'none',
        cookie_expires: CHOICE_DAYS * 24 * 60 * 60,
        cookie_update: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    document.head.appendChild(script);
};

/** Stops the sending at once (Google's own switch) and deletes the cookies. */
const stopGoogleAnalytics = (id: string): void => {
    analyticsWindow()[`ga-disable-${id}`] = true;
    removeAnalyticsCookies();
};

/** Starts or stops Google Analytics to match the stored choice: on page load, and when another tab changes it. */
export const applyAnalyticsChoice = (): void => {
    if (!ANALYTICS_ENABLED) return;
    if (currentChoice() === 'yes') startGoogleAnalytics(MEASUREMENT_ID);
    else stopGoogleAnalytics(MEASUREMENT_ID);
};

export const chooseAnalytics = (choice: AnalyticsChoice): void => {
    try {
        localStorage.setItem(KEY, choiceRecord(choice, Date.now()));
    } catch {
        // Storage unavailable (e.g. private browsing): the choice holds for this page only.
    }
    sessionChoice = choice;
    if (ANALYTICS_ENABLED) {
        if (choice === 'yes') startGoogleAnalytics(MEASUREMENT_ID);
        else stopGoogleAnalytics(MEASUREMENT_ID);
    }
    settingsOpen = false;
    changed();
};

/** Counts a page: called on every change of page while the visitor has accepted. */
export const sendPageView = (path: string, title: string): void => {
    const w = analyticsWindow();
    if (!ANALYTICS_ENABLED || currentChoice() !== 'yes' || !w.gtag) return;
    const page = { page_location: analyticsLocation(window.location.origin, path), page_title: title };
    w.gtag('set', page);
    w.gtag('event', 'page_view', { ...page, send_to: MEASUREMENT_ID });
};

export const openCookieSettings = (): void => {
    settingsOpen = true;
    changed();
};

export const closeCookieSettings = (): void => {
    settingsOpen = false;
    changed();
};

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    window.addEventListener('storage', listener);
    return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', listener);
    };
};

/** The visitor's choice; re-renders when it changes, also from another tab. */
export const useAnalyticsChoice = (): AnalyticsChoice | undefined => useSyncExternalStore(subscribe, currentChoice);

/** Whether "Cookie settings" has opened the banner. */
export const useCookieSettingsOpen = (): boolean => useSyncExternalStore(subscribe, () => settingsOpen);
