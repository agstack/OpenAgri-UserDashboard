import WKT from 'ol/format/WKT';
import { getArea } from 'ol/sphere';

import { normaliseNumber, numberProblem } from './formValidation';

const wktFormat = new WKT();

/**
 * Area on the ground of a parcel boundary given as WKT (EPSG:4326, "lon lat"), in square metres.
 * Measured on the sphere, which for field-sized parcels is within a fraction of a percent of a
 * survey figure. Null when there is no boundary or it can't be read.
 */
export const boundaryAreaM2 = (wkt: string | null | undefined): number | null => {
    if (!wkt?.trim()) return null;
    try {
        const area = getArea(wktFormat.readGeometry(wkt), { projection: 'EPSG:4326' });
        return Number.isFinite(area) && area > 0 ? area : null;
    } catch {
        return null;
    }
};

export type AreaUnit = 'm2' | 'ha' | 'stremma' | 'acre';

/** Units a farmer can type the area in. Farm Calendar always stores square metres. */
export const AREA_UNITS: Record<AreaUnit, { label: string; squareMetres: number; decimals: number }> = {
    m2: { label: 'm²', squareMetres: 1, decimals: 2 },
    ha: { label: 'ha', squareMetres: 10_000, decimals: 4 },
    // The Greek stremma: 1,000 m².
    stremma: { label: 'stremma', squareMetres: 1_000, decimals: 3 },
    acre: { label: 'acres', squareMetres: 4_046.8564224, decimals: 4 },
};

const stripZeros = (text: string) => (text.includes('.') ? text.replace(/\.?0+$/, '') : text);

/** A typed value in `unit` as square metres, or null when it isn't a number. */
export const toSquareMetres = (text: string | null | undefined, unit: AreaUnit): number | null => {
    const value = normaliseNumber(text);
    if (!value || numberProblem(value)) return null;
    return Number(value) * AREA_UNITS[unit].squareMetres;
};

/** Square metres as the plain number to show in the field for `unit` (no thousands separators). */
export const inUnitText = (squareMetres: number, unit: AreaUnit): string =>
    stripZeros((squareMetres / AREA_UNITS[unit].squareMetres).toFixed(AREA_UNITS[unit].decimals));

/** Square metres as the value sent to Farm Calendar (at most two decimals). */
export const squareMetresText = (squareMetres: number): string => stripZeros(squareMetres.toFixed(2));

/** For reading: "18,374 m²", "1.84 ha". */
export const formatArea = (squareMetres: number, unit: AreaUnit): string => {
    const { label, squareMetres: per } = AREA_UNITS[unit];
    const value = squareMetres / per;
    const digits = unit === 'm2' ? 0 : value < 10 ? 2 : 1;
    return `${value.toLocaleString('en-GB', { maximumFractionDigits: digits })} ${label}`;
};

/** Whether two areas are the same for a farmer's purposes: within 1% (or 1 m²). */
export const sameArea = (a: number, b: number): boolean => Math.abs(a - b) <= Math.max(1, 0.01 * Math.max(a, b));
