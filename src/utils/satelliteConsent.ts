import { useSyncExternalStore } from 'react';

/**
 * Satellite pictures come from Mapbox (USA), which sees the visitor's internet address. So they are loaded
 * only after the person has chosen them: by picking "Satellite" on a map, or "Show satellite pictures" in the
 * parcel chooser. Until then maps open on the street map and parcel pictures show the parcel's outline.
 * The choice is remembered in this browser, and can be withdrawn ("Stop satellite pictures": in the parcel chooser
 * and on the privacy page).
 */
const KEY = 'oa:satellite-allowed';
// Choices made before this rule: someone who already picked "Satellite" on a map counts as having chosen it.
const EARLIER_CHOICES = ['oa:map-background:draw', 'oa:map-background:overview'];

const listeners = new Set<() => void>();

export const satelliteAllowed = (): boolean => {
    try {
        const choice = localStorage.getItem(KEY);
        if (choice !== null) return choice === 'yes';
        return EARLIER_CHOICES.some((k) => localStorage.getItem(k) === 'satellite');
    } catch {
        return false;
    }
};

export const allowSatellite = (): void => {
    try {
        localStorage.setItem(KEY, 'yes');
    } catch {
        // Storage unavailable (e.g. private browsing): allowed for this page only.
    }
    listeners.forEach((listener) => listener());
};

/** Each map's own street map / satellite choice (see useMapBackground). */
const MAP_BACKGROUND_PREFIX = 'oa:map-background:';

/**
 * Withdraws the choice: no more satellite pictures in this browser. Every map whose last choice was satellite opens
 * on the street map again, and parcel pictures show the outline. Picking satellite again asks for them anew.
 */
export const withdrawSatellite = (): void => {
    try {
        localStorage.setItem(KEY, 'no');
        const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
        keys.forEach((k) => {
            if (k?.startsWith(MAP_BACKGROUND_PREFIX) && localStorage.getItem(k) === 'satellite') {
                localStorage.setItem(k, 'map');
            }
        });
    } catch {
        // Storage unavailable: nothing was kept, so there is nothing to withdraw.
    }
    listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    window.addEventListener('storage', listener);
    return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', listener);
    };
};

/** Whether satellite pictures may be loaded; re-renders when the person allows or withdraws them. */
export const useSatelliteAllowed = (): boolean => useSyncExternalStore(subscribe, satelliteAllowed);
