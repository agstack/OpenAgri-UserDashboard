import { describe, expect, it } from 'vitest';
import {
    AREA_UNITS,
    areaMismatch,
    boundaryAreaM2,
    formatArea,
    inUnitText,
    sameArea,
    savedAreaUnit,
    squareMetresText,
    toSquareMetres,
} from './parcelArea';

// About 100 m × 100 m near the equator.
const SQUARE = 'POLYGON((0 0, 0.000898 0, 0.000898 0.000904, 0 0.000904, 0 0))';

describe('boundaryAreaM2', () => {
    it('measures a boundary on the sphere, in square metres', () => {
        const area = boundaryAreaM2(SQUARE) ?? 0;
        expect(area).toBeGreaterThan(9_900);
        expect(area).toBeLessThan(10_100);
    });

    it('gives null without a usable boundary', () => {
        for (const wkt of [undefined, null, '', '   ', 'POLYGON((nonsense))', 'not wkt at all']) {
            expect(boundaryAreaM2(wkt), String(wkt)).toBeNull();
        }
    });
});

describe('units', () => {
    it('converts typed values to square metres', () => {
        expect(toSquareMetres('1.5', 'ha')).toBe(15_000);
        expect(toSquareMetres('2,5', 'stremma')).toBe(2_500);
        expect(toSquareMetres('1', 'acre')).toBeCloseTo(4_046.8564224);
        expect(toSquareMetres('abc', 'ha')).toBeNull();
        expect(toSquareMetres('', 'ha')).toBeNull();
    });

    it('shows square metres in a unit without trailing zeros', () => {
        expect(inUnitText(15_000, 'ha')).toBe('1.5');
        expect(inUnitText(10_000, 'ha')).toBe('1');
        expect(inUnitText(1_234.5, 'm2')).toBe('1234.5');
        expect(inUnitText(2_500, 'stremma')).toBe('2.5');
    });

    it('sends at most two decimals', () => {
        expect(squareMetresText(1_234.5678)).toBe('1234.57');
        expect(squareMetresText(100)).toBe('100');
    });

    it('formats areas for reading', () => {
        expect(formatArea(18_374, 'm2')).toBe('18,374 m²');
        expect(formatArea(18_374, 'ha')).toBe('1.84 ha');
        expect(formatArea(107_500, 'ha')).toBe('10.75 ha');
        expect(formatArea(2_000_000, 'ha')).toBe('200 ha');
        expect(formatArea(30, 'ha')).toBe('0.003 ha');
    });

    it('knows four units, with square metres as the base', () => {
        expect(Object.keys(AREA_UNITS)).toEqual(['m2', 'ha', 'stremma', 'acre']);
        expect(AREA_UNITS.m2.squareMetres).toBe(1);
    });

    it('falls back when no unit was saved or storage is not there', () => {
        expect(savedAreaUnit()).toBe('m2');
        expect(savedAreaUnit('ha')).toBe('ha');
    });
});

describe('comparing areas', () => {
    it('treats areas within 1 % (or 1 m²) as the same', () => {
        expect(sameArea(10_000, 10_090)).toBe(true);
        expect(sameArea(10_000, 10_200)).toBe(false);
        expect(sameArea(50, 50.9)).toBe(true);
    });

    it('spots a figure typed in another unit', () => {
        expect(areaMismatch(10.75, 107_500)).toEqual({ kind: 'unit', unit: 'ha', squareMetres: 107_500 });
        expect(areaMismatch(18, 18_100)).toEqual({ kind: 'unit', unit: 'stremma', squareMetres: 18_000 });
    });

    it('says when a figure and its boundary are simply far apart', () => {
        expect(areaMismatch(500, 20_000)).toEqual({ kind: 'different' });
    });

    it('says nothing when they are close, or one is missing', () => {
        expect(areaMismatch(10_500, 10_000)).toBeNull();
        expect(areaMismatch(null, 10_000)).toBeNull();
        expect(areaMismatch(10_000, null)).toBeNull();
        expect(areaMismatch(0, 10_000)).toBeNull();
    });
});
