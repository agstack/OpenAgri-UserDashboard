import dayjs from 'dayjs';
import { monthRanges, parcelMonthURL } from '@utils/calendarMonths';
import { getApiUrl } from '@utils/apiUrl';
import { fetchWithSession } from '@utils/sessionFetch';

/**
 * Lists the offline pages read, downloaded whole. The fertiliser and pesticide catalogues are left
 * out: they can hold tens of thousands of entries (about 40,000 fertilisers on one server), and the
 * pages never read the whole list back (the catalogue pages ask for one page at a time, the pickers
 * search and fetch a saved choice on its own).
 */
const GLOBAL_ENDPOINTS = [
    'proxy/farmcalendar/api/v1/FarmCalendarActivityTypes/?format=json',
    'proxy/farmcalendar/api/v1/Farm/?format=json',
    'proxy/farmcalendar/api/v1/FarmParcels/?format=json',
    'proxy/farmcalendar/api/v1/FarmAnimals/?format=json',
    'proxy/farmcalendar/api/v1/AgriculturalMachines/?format=json',
    'proxy/farmcalendar/api/v1/Observations/?format=json',
    'proxy/pdm/api/v1/crop/',
    'proxy/pdm/api/v1/disease/',
    'proxy/pdm/api/v1/threat-model/',
    'proxy/irrigation/api/v1/dataset/soil-types/',
    'proxy/farmcalendar/api/v1/FarmCrops/?format=json',
    'me/',
];

export interface PrefetchParcel {
    id: string;
    lat: number | null;
    lon: number | null;
}

export const buildPrefetchURLs = (parcels: PrefetchParcel[], from: dayjs.Dayjs, to: dayjs.Dayjs): string[] => {
    const urls = [...GLOBAL_ENDPOINTS];
    const months = monthRanges(from, to);

    for (const p of parcels) {
        for (const month of months) {
            urls.push(parcelMonthURL(p.id, month));
        }
        urls.push(`proxy/farmcalendar/api/v1/FarmCrops/?format=json&parcel=${p.id}`);
        if (p.lat !== null && p.lon !== null) {
            urls.push(
                `proxy/weather_data/api/data/forecast5/?lat=${p.lat}&lon=${p.lon}`,
                `proxy/weather_data/api/data/spray-forecast/?lat=${p.lat}&lon=${p.lon}`,
                `proxy/weather_data/api/data/flight-forecast5/?lat=${p.lat}&lon=${p.lon}&parcel_id=${p.id}`,
            );
        }
    }
    return urls;
};

interface PrefetchResult {
    url: string;
    ok: boolean;
    status: number;
}

const fetchOne = async (url: string, token: string): Promise<PrefetchResult> => {
    const apiUrl = getApiUrl();
    try {
        const res = await fetchWithSession(apiUrl + url, { access: token }, { method: 'GET' });
        return { url, ok: res.ok, status: res.status };
    } catch {
        return { url, ok: false, status: 0 };
    }
};

export const runPrefetch = async (
    urls: string[],
    token: string,
    concurrency: number,
    onProgress: (done: number, total: number, lastFailure: PrefetchResult | null) => void,
): Promise<PrefetchResult[]> => {
    const results: PrefetchResult[] = [];
    let cursor = 0;

    const worker = async () => {
        while (cursor < urls.length) {
            const idx = cursor++;
            const result = await fetchOne(urls[idx], token);
            results.push(result);
            onProgress(results.length, urls.length, result.ok ? null : result);
        }
    };

    await Promise.all(Array.from({ length: Math.min(concurrency, urls.length) }, worker));
    return results;
};

export const statusText = (status: number): string => {
    if (status === 0) return 'Network error (no response)';
    switch (status) {
        case 400:
            return 'Bad request';
        case 401:
            return 'Unauthorized';
        case 403:
            return 'Forbidden';
        case 404:
            return 'Not found';
        case 408:
            return 'Request timeout';
        case 429:
            return 'Too many requests';
        case 500:
            return 'Internal server error';
        case 502:
            return 'Bad gateway';
        case 503:
            return 'Service unavailable';
        case 504:
            return 'Gateway timeout';
    }
    if (status >= 400 && status < 500) return `Client error (${status})`;
    if (status >= 500 && status < 600) return `Server error (${status})`;
    return `Status ${status}`;
};

export const DEFAULT_FROM_OFFSET_DAYS = 90;
export const DEFAULT_TO_OFFSET_DAYS = 90;
export const MAX_RANGE_DAYS = 365;

/**
 * How long a prepared copy stays usable offline. Must match the offline caches' maxAgeSeconds in
 * vite.config.ts (oa-user-semi, oa-user-live, oa-forecast-v2). Online, pages always fetch fresh data first.
 */
export const OFFLINE_KEEP_DAYS = 7;

/** What was prepared last, shown when the window opens again; removed at sign-out with the cached data. */
export const OFFLINE_PREPARED_KEY = 'oa-offline-prepared';

export interface OfflinePrepared {
    /** When it was prepared (ISO). */
    at: string;
    /** Usable offline until (ISO). */
    until: string;
    /** Parcel names, as shown in the window. */
    parcels: string[];
}

/** The last preparation, while it is still usable. */
export const readOfflinePrepared = (): OfflinePrepared | null => {
    try {
        const value = JSON.parse(localStorage.getItem(OFFLINE_PREPARED_KEY) ?? 'null');
        return value && dayjs(value.until).isAfter(dayjs()) ? (value as OfflinePrepared) : null;
    } catch {
        return null;
    }
};

export const defaultDateRange = () => ({
    from: dayjs().subtract(DEFAULT_FROM_OFFSET_DAYS, 'day'),
    to: dayjs().add(DEFAULT_TO_OFFSET_DAYS, 'day'),
});
