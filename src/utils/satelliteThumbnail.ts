import { satelliteAllowed } from '@utils/satelliteConsent';
import { mapboxToken } from '@utils/mapBackground';
import { parseWKTPolygonRings } from '@utils/wktPolygon';

/**
 * A small satellite picture of a parcel with its boundary drawn on it, from Mapbox's Static Images
 * API (the same imagery as the dashboard's satellite maps). The boundary looks as it does on the
 * parcel page's satellite map: yellow with a dark edge. Each picture is one request against the
 * monthly free allowance until the browser has cached it.
 */

// Long boundaries are thinned so the address stays well under the API's 8,192 characters.
const MAX_POINTS = 80;
const MAX_RINGS = 5;

const encodeSigned = (value: number): string => {
    let v = value < 0 ? ~(value << 1) : value << 1;
    let out = '';
    while (v >= 0x20) {
        out += String.fromCharCode((0x20 | (v & 0x1f)) + 63);
        v >>= 5;
    }
    return out + String.fromCharCode(v + 63);
};

/** Points as an encoded polyline (precision 5), the form Mapbox's static map paths take. */
export const encodePolyline = (points: [number, number][]): string => {
    let lastLat = 0;
    let lastLng = 0;
    let out = '';
    for (const [lng, lat] of points) {
        const latE5 = Math.round(lat * 1e5);
        const lngE5 = Math.round(lng * 1e5);
        out += encodeSigned(latE5 - lastLat) + encodeSigned(lngE5 - lastLng);
        lastLat = latE5;
        lastLng = lngE5;
    }
    return out;
};

const thin = (ring: [number, number][]): [number, number][] => {
    if (ring.length <= MAX_POINTS) return ring;
    const step = Math.ceil(ring.length / MAX_POINTS);
    return [...ring.filter((_, i) => i % step === 0), ring[ring.length - 1]];
};

/**
 * The picture's address for a boundary, `size` pixels square; undefined without a boundary or a Mapbox token,
 * and until the person has chosen satellite pictures (see satelliteConsent).
 */
export const satelliteThumbnailUrl = (
    wkt: string | null | undefined,
    size: number,
    allowed: boolean = satelliteAllowed(),
): string | undefined => {
    const token = mapboxToken();
    if (!token || !wkt || !allowed) return undefined;
    const rings = parseWKTPolygonRings(wkt).slice(0, MAX_RINGS);
    if (!rings.length) return undefined;
    const overlays = rings
        .flatMap((ring) => {
            const line = encodeURIComponent(encodePolyline(thin(ring)));
            return [`path-4+000000-0.55(${line})`, `path-2+ffe14d-1+ffe14d-0.15(${line})`];
        })
        .join(',');
    const px = Math.max(32, Math.min(640, Math.round(size)));
    return (
        `https://api.mapbox.com/styles/v1/mapbox/satellite-v9/static/${overlays}/auto/${px}x${px}@2x` +
        `?padding=${Math.round(px * 0.14)}&attribution=false&logo=false&access_token=${encodeURIComponent(token)}`
    );
};

/** Credit for the pictures, shown once wherever they appear (Mapbox's terms ask for it). */
export const SATELLITE_CREDIT = 'Satellite images © Mapbox © Maxar';
