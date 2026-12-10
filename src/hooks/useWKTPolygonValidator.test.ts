import { describe, expect, it } from 'vitest';
import { boundaryProblem, checkWKTPolygon } from './useWKTPolygonValidator';

const SQUARE = 'POLYGON ((30 10, 40 10, 40 20, 30 20, 30 10))';

describe('checkWKTPolygon', () => {
    it('accepts a polygon in any case and spacing, and writes it in the standard form', () => {
        expect(checkWKTPolygon('  polygon((30 10,40 10,  40 20,30 20, 30 10)) ')).toEqual({ wkt: SQUARE });
    });

    it('keeps holes', () => {
        const withHole = 'POLYGON ((0 0, 10 0, 10 10, 0 10, 0 0), (2 2, 4 2, 4 4, 2 2))';
        expect(checkWKTPolygon(withHole).wkt).toBe(withHole);
    });

    it('accepts a MULTIPOLYGON only when asked to', () => {
        const multi = 'MULTIPOLYGON (((30 10, 40 40, 20 40, 30 10)), ((15 5, 25 5, 20 15, 15 5)))';
        expect(checkWKTPolygon(multi).problem).toBe('Only a single POLYGON is supported, not a MULTIPOLYGON.');
        expect(checkWKTPolygon(multi, { allowMultiPolygon: true })).toEqual({ wkt: multi });
    });

    it('explains what is wrong', () => {
        const problems: [string, string][] = [
            ['', 'Required.'],
            ['LINESTRING (0 0, 1 1)', 'The text must start with POLYGON'],
            ['POLYGON EMPTY', 'The polygon is empty. Add its points.'],
            ['POLYGON Z ((0 0 1, 1 0 1, 1 1 1, 0 0 1))', 'without Z or M values'],
            ['POLYGON (30 10, 40 10, 40 20, 30 10)', 'Check the brackets'],
            ['POLYGON ((30 10, 40, 40 20, 30 10))', 'Point 2 of the outline is "40"; it should be two numbers'],
            ['POLYGON ((30 10, , 40 20, 30 10))', 'Point 2 of the outline is missing. Check for an extra comma.'],
            ['POLYGON ((30 10, 40 x, 40 20, 30 10))', '"x" is not a number'],
            ['POLYGON ((30 10, 190 10, 40 20, 30 10))', 'has longitude 190; it must be between -180 and 180'],
            [
                'POLYGON ((30 10, 40 95, 40 20, 30 10))',
                'has latitude 95; it must be between -90 and 90. WKT lists longitude first',
            ],
            ['POLYGON ((30 10, 40 10, 30 10))', 'The outline has 3 points; a closed polygon needs at least 4'],
            [
                'POLYGON ((30 10, 40 10, 40 20, 30 20))',
                'The outline is not closed: the last point must be the same as the first (30 10)',
            ],
            ['POLYGON ((30 10, 40 10, 30 10, 30 10))', 'The outline needs at least 3 different points.'],
            ['POLYGON ((0 0, 1 1, 2 2, 0 0))', "lie on one line, so they don't enclose an area"],
            ['POLYGON ((0 0, 10 0, 10 10, 0 0), (1 1, 2 1, 1 1))', 'Hole 1 has 3 points'],
        ];
        for (const [wkt, message] of problems) {
            expect(checkWKTPolygon(wkt).problem, wkt).toContain(message);
            expect(checkWKTPolygon(wkt).wkt, wkt).toBeUndefined();
        }
    });

    it('names the polygon of a MULTIPOLYGON in its messages', () => {
        const multi = 'MULTIPOLYGON (((0 0, 10 0, 10 10, 0 0)), ((0 0, 5 5, 0 0)))';
        expect(checkWKTPolygon(multi, { allowMultiPolygon: true }).problem).toBe(
            'The outline of polygon 2 has 3 points; a closed polygon needs at least 4 (the last one repeats the first).',
        );
    });
});

describe('boundaryProblem', () => {
    it('accepts polygons and multipolygons, and leaves an empty boundary to the required check', () => {
        expect(boundaryProblem(SQUARE)).toBeUndefined();
        expect(boundaryProblem('MULTIPOLYGON (((30 10, 40 40, 20 40, 30 10)))')).toBeUndefined();
        expect(boundaryProblem('')).toBeUndefined();
        expect(boundaryProblem(null)).toBeUndefined();
        expect(boundaryProblem('POLYGON ((30 10, 40 10, 40 20, 30 20))')).toContain('is not closed');
    });
});
