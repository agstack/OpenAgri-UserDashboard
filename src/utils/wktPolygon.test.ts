import { describe, expect, it } from 'vitest';
import { parseWKTPolygonRings, wktFirstLatLong } from './wktPolygon';

describe('parseWKTPolygonRings', () => {
    it('reads the rings of a polygon or multipolygon as [longitude, latitude]', () => {
        expect(parseWKTPolygonRings('POLYGON ((30 10, 40 40, 20 40, 30 10))')).toEqual([
            [
                [30, 10],
                [40, 40],
                [20, 40],
                [30, 10],
            ],
        ]);
        expect(parseWKTPolygonRings('MULTIPOLYGON (((0 0, 1 0, 1 1, 0 0)), ((5 5, 6 5, 6 6, 5 5)))')).toHaveLength(2);
    });

    it('skips points it cannot read and rings that are too short', () => {
        expect(parseWKTPolygonRings('POLYGON ((0 0, x y, 1 0, 1 1, 0 0), (2 2, 3 3))')).toEqual([
            [
                [0, 0],
                [1, 0],
                [1, 1],
                [0, 0],
            ],
        ]);
    });

    it('gives nothing for other geometries or empty text', () => {
        expect(parseWKTPolygonRings('POINT (1 2)')).toEqual([]);
        expect(parseWKTPolygonRings('')).toEqual([]);
        expect(parseWKTPolygonRings('POLYGON EMPTY')).toEqual([]);
    });
});

describe('wktFirstLatLong', () => {
    it('flips the first point to latitude and longitude', () => {
        expect(wktFirstLatLong('POLYGON ((3.03 50.95, 3.04 50.95, 3.04 50.96, 3.03 50.95))')).toEqual({
            lat: 50.95,
            long: 3.03,
        });
        expect(wktFirstLatLong('POINT (1 2)')).toBeNull();
    });
});
