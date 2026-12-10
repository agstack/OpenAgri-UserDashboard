import { afterEach, describe, expect, it, vi } from 'vitest';
import { getApiUrl } from './apiUrl';
import { SATELLITE_CREDIT, encodePolyline, satelliteThumbnailUrl } from './satelliteThumbnail';
import { allowSatellite, satelliteAllowed, withdrawSatellite } from './satelliteConsent';
import { readSavedSession } from './savedSession';

const memoryStorage = (initial: Record<string, string> = {}) => {
    const data = new Map(Object.entries(initial));
    return {
        get length() {
            return data.size;
        },
        key: (index: number) => Array.from(data.keys())[index] ?? null,
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => {
            data.set(key, value);
        },
        removeItem: (key: string) => {
            data.delete(key);
        },
    };
};
const brokenStorage = {
    getItem: () => {
        throw new Error('storage disabled');
    },
    setItem: () => {
        throw new Error('storage disabled');
    },
};

afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

describe('readSavedSession', () => {
    it('reads the session saved in this browser', () => {
        vi.stubGlobal('localStorage', memoryStorage({ session: JSON.stringify({ user: { token: 'a' } }) }));
        expect(readSavedSession()).toEqual({ user: { token: 'a' } });
    });

    it('means signed out when there is none, it is not valid JSON, or storage is unavailable', () => {
        vi.stubGlobal('localStorage', memoryStorage());
        expect(readSavedSession()).toBeNull();
        vi.stubGlobal('localStorage', memoryStorage({ session: '{"user": {"token": ' }));
        expect(readSavedSession()).toBeNull();
        vi.stubGlobal('localStorage', brokenStorage);
        expect(readSavedSession()).toBeNull();
    });
});

describe('getApiUrl', () => {
    it('prefers the address set when the container starts', () => {
        vi.stubEnv('VITE_API_URL', 'https://built.example/');
        vi.stubGlobal('window', { env: { VITE_API_URL: 'https://gk.example/' } });
        expect(getApiUrl()).toBe('https://gk.example/');
    });

    it('falls back to the built-in address when none (or an empty one) is set', () => {
        vi.stubEnv('VITE_API_URL', 'https://built.example/');
        vi.stubGlobal('window', { env: { VITE_API_URL: '' } });
        expect(getApiUrl()).toBe('https://built.example/');
        vi.stubGlobal('window', {});
        expect(getApiUrl()).toBe('https://built.example/');
    });
});

describe('satellite consent', () => {
    it('is off until chosen, then remembered', () => {
        vi.stubGlobal('localStorage', memoryStorage());
        expect(satelliteAllowed()).toBe(false);
        allowSatellite();
        expect(satelliteAllowed()).toBe(true);
    });

    it('counts an earlier choice of the satellite map', () => {
        vi.stubGlobal('localStorage', memoryStorage({ 'oa:map-background:draw': 'satellite' }));
        expect(satelliteAllowed()).toBe(true);
    });

    it('stays off when storage is unavailable', () => {
        vi.stubGlobal('localStorage', brokenStorage);
        expect(satelliteAllowed()).toBe(false);
        expect(() => allowSatellite()).not.toThrow();
        expect(() => withdrawSatellite()).not.toThrow();
    });

    it('can be withdrawn: maps that showed satellite open on the street map again', () => {
        const storage = memoryStorage({
            'oa:satellite-allowed': 'yes',
            'oa:map-background:draw': 'satellite',
            'oa:map-background:overview': 'map',
            'oa:area-unit': 'ha',
        });
        vi.stubGlobal('localStorage', storage);
        withdrawSatellite();
        expect(satelliteAllowed()).toBe(false);
        expect(storage.getItem('oa:map-background:draw')).toBe('map');
        expect(storage.getItem('oa:map-background:overview')).toBe('map');
        expect(storage.getItem('oa:area-unit')).toBe('ha');
    });

    it('withdrawn outweighs an earlier choice of the satellite map, until chosen again', () => {
        vi.stubGlobal('localStorage', memoryStorage({ 'oa:map-background:overview': 'satellite' }));
        withdrawSatellite();
        expect(satelliteAllowed()).toBe(false);
        allowSatellite();
        expect(satelliteAllowed()).toBe(true);
    });
});

describe('satellite thumbnails', () => {
    it("encodes points as Google's polyline format", () => {
        // The example in the format's documentation.
        expect(
            encodePolyline([
                [-120.2, 38.5],
                [-120.95, 40.7],
                [-126.453, 43.252],
            ]),
        ).toBe('_p~iF~ps|U_ulLnnqC_mqNvxq`@');
        expect(encodePolyline([])).toBe('');
    });

    const boundary = 'POLYGON ((3.03 50.95, 3.04 50.95, 3.04 50.96, 3.03 50.95))';

    it('builds the picture address only with a public token, a boundary and consent', () => {
        vi.stubGlobal('window', { env: { VITE_MAPBOX_TOKEN: 'pk.abc.def' } });
        const url = satelliteThumbnailUrl(boundary, 96, true) ?? '';
        expect(url).toMatch(
            /^https:\/\/api\.mapbox\.com\/styles\/v1\/mapbox\/satellite-v9\/static\/path-4\+000000-0\.55\(/,
        );
        expect(url).toContain('/auto/96x96@2x?padding=13&');
        expect(url).toContain('access_token=pk.abc.def');
        expect(satelliteThumbnailUrl(boundary, 96, false)).toBeUndefined();
        expect(satelliteThumbnailUrl('', 96, true)).toBeUndefined();
        expect(satelliteThumbnailUrl('POINT (1 2)', 96, true)).toBeUndefined();
        expect(SATELLITE_CREDIT).toContain('Mapbox');
    });

    it('keeps the picture size between 32 and 640 pixels', () => {
        vi.stubGlobal('window', { env: { VITE_MAPBOX_TOKEN: 'pk.abc.def' } });
        expect(satelliteThumbnailUrl(boundary, 5000, true)).toContain('/auto/640x640@2x');
        expect(satelliteThumbnailUrl(boundary, 10, true)).toContain('/auto/32x32@2x');
    });

    it('never uses a secret token', () => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        vi.stubGlobal('window', { env: { VITE_MAPBOX_TOKEN: 'sk.secret.token' } });
        expect(satelliteThumbnailUrl(boundary, 96, true)).toBeUndefined();
    });
});
