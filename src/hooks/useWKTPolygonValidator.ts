import { useState } from 'react';

export interface WKTPolygonCheck {
    /** The polygon in the standard form "POLYGON ((lon lat, ...), (...))", when it is valid. */
    wkt?: string;
    /** What is wrong, in plain words, when it is not. */
    problem?: string;
}

export interface WKTPolygonOptions {
    /** Also accept a MULTIPOLYGON (several polygons in one), as a parcel boundary may be. */
    allowMultiPolygon?: boolean;
}

const EXAMPLE = 'POLYGON ((30 10, 40 40, 20 40, 10 20, 30 10))';
const MULTI_EXAMPLE = 'MULTIPOLYGON (((30 10, 40 40, 20 40, 30 10)), ((15 5, 25 5, 20 15, 15 5)))';
const NUMBER = /^-?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/;
/** One or more bracketed rings separated by commas. */
const RINGS = String.raw`\([^()]*\)(?:\s*,\s*\([^()]*\))*`;
/** POLYGON, then its rings, all inside one more pair of brackets. */
const POLYGON = new RegExp(String.raw`^POLYGON\s*\(\s*(${RINGS})\s*\)$`, 'i');
/** One polygon of a MULTIPOLYGON: its rings inside one more pair of brackets. */
const POLYGON_PART = String.raw`\(\s*${RINGS}\s*\)`;
/** MULTIPOLYGON, then one or more polygons separated by commas, all inside one more pair of brackets. */
const MULTIPOLYGON = new RegExp(
    String.raw`^MULTIPOLYGON\s*\(\s*(${POLYGON_PART}(?:\s*,\s*${POLYGON_PART})*)\s*\)$`,
    'i',
);
/** A bracketed ring, without the brackets of the polygon around it. */
const RING = /\([^()]*\)/g;

/** Twice the signed area of a ring (shoelace formula); 0 when all points lie on one line. */
const doubledArea = (ring: number[][]) =>
    ring.slice(0, -1).reduce((sum, [x1, y1], i) => {
        const [x2, y2] = ring[i + 1];
        return sum + (x1 * y2 - x2 * y1);
    }, 0);

/**
 * Checks the rings of one polygon (the outline first, then any holes) and returns their points as
 * written, or what is wrong. `polygon` numbers the polygon within a MULTIPOLYGON, for the messages.
 */
const checkRings = (ringTexts: string[], polygon?: number): { rings: string[][][]; problem?: string } => {
    const rings: string[][][] = [];
    for (const [r, ringText] of ringTexts.entries()) {
        const where = `${r === 0 ? 'the outline' : `hole ${r}`}${polygon ? ` of polygon ${polygon}` : ''}`;
        const subject = `${where[0].toUpperCase()}${where.slice(1)}`;
        const tokens = ringText
            .slice(1, -1)
            .split(',')
            .map((point) => point.trim().split(/\s+/).filter(Boolean));
        const values: number[][] = [];

        for (const [p, point] of tokens.entries()) {
            const at = `Point ${p + 1} of ${where}`;
            if (point.length !== 2) {
                const shown = point.join(' ');
                return {
                    rings,
                    problem: shown
                        ? `${at} is "${shown}"; it should be two numbers: longitude and latitude.`
                        : `${at} is missing. Check for an extra comma.`,
                };
            }
            const notNumber = point.find((t) => !NUMBER.test(t));
            if (notNumber) return { rings, problem: `${at}: "${notNumber}" is not a number.` };

            const [lon, lat] = point.map(Number);
            if (lon < -180 || lon > 180) {
                return { rings, problem: `${at} has longitude ${point[0]}; it must be between -180 and 180.` };
            }
            if (lat < -90 || lat > 90) {
                return {
                    rings,
                    problem: `${at} has latitude ${point[1]}; it must be between -90 and 90. WKT lists longitude first, then latitude.`,
                };
            }
            values.push([lon, lat]);
        }

        if (values.length < 4) {
            return {
                rings,
                problem: `${subject} has ${values.length} point${values.length === 1 ? '' : 's'}; a closed polygon needs at least 4 (the last one repeats the first).`,
            };
        }
        const [first, last] = [values[0], values[values.length - 1]];
        if (first[0] !== last[0] || first[1] !== last[1]) {
            return {
                rings,
                problem: `${subject} is not closed: the last point must be the same as the first (${tokens[0].join(' ')}).`,
            };
        }
        if (new Set(values.map((v) => v.join(' '))).size < 3) {
            return { rings, problem: `${subject} needs at least 3 different points.` };
        }
        if (doubledArea(values) === 0) {
            return { rings, problem: `The points of ${where} lie on one line, so they don't enclose an area.` };
        }
        rings.push(tokens);
    }
    return { rings };
};

/** The rings of one polygon in the standard form "((lon lat, ...), (...))". */
const ringsText = (rings: string[][][]) =>
    `((${rings.map((ring) => ring.map((point) => point.join(' ')).join(', ')).join('), (')}))`;

/**
 * Checks text that should hold one WKT polygon, e.g. "POLYGON ((30 10, 40 40, 20 40, 30 10))", or with
 * `allowMultiPolygon` also a MULTIPOLYGON, e.g. "MULTIPOLYGON (((30 10, 40 40, 20 40, 30 10)), ((...)))".
 * Any letter case and spacing is accepted. Each point is "longitude latitude", with the longitude
 * between -180 and 180 and the latitude between -90 and 90. Every ring (each outline and any holes)
 * needs at least 4 points, with the last point repeating the first, and at least 3 different points.
 */
export const checkWKTPolygon = (
    content: string,
    { allowMultiPolygon = false }: WKTPolygonOptions = {},
): WKTPolygonCheck => {
    const text = content.trim();
    if (!text) return { problem: 'Required.' };

    const multi = /^MULTIPOLYGON\b/i.test(text);
    if (multi && !allowMultiPolygon) {
        return { problem: 'Only a single POLYGON is supported, not a MULTIPOLYGON.' };
    }
    if (!multi && !/^POLYGON\b/i.test(text)) {
        return {
            problem: `The text must start with ${allowMultiPolygon ? 'POLYGON or MULTIPOLYGON' : 'POLYGON'}, e.g. ${EXAMPLE}`,
        };
    }
    if (/^(MULTI)?POLYGON\s+EMPTY$/i.test(text)) {
        return { problem: 'The polygon is empty. Add its points.' };
    }
    if (/^(MULTI)?POLYGON\s*(Z|M|ZM)\b/i.test(text)) {
        return { problem: 'Use two numbers per point (longitude and latitude), without Z or M values.' };
    }

    if (multi) {
        const match = MULTIPOLYGON.exec(text);
        if (!match) {
            return {
                problem: `Check the brackets: each polygon's points go inside double brackets, and all the polygons inside one more pair, e.g. ${MULTI_EXAMPLE}`,
            };
        }
        const polygons: string[][][][] = [];
        for (const [p, part] of (match[1].match(new RegExp(POLYGON_PART, 'g')) ?? []).entries()) {
            const { rings, problem } = checkRings(part.match(RING) ?? [], p + 1);
            if (problem) return { problem };
            polygons.push(rings);
        }
        return { wkt: `MULTIPOLYGON (${polygons.map(ringsText).join(', ')})` };
    }

    const match = POLYGON.exec(text);
    if (!match) {
        return { problem: `Check the brackets: the points go inside double brackets, e.g. ${EXAMPLE}` };
    }
    const { rings, problem } = checkRings(match[1].match(RING) ?? []);
    if (problem) return { problem };
    return { wkt: `POLYGON ${ringsText(rings)}` };
};

/**
 * What is wrong with a parcel boundary (a POLYGON or MULTIPOLYGON, as Farm Calendar accepts), or
 * undefined when it is fine or empty (whether one is required is checked separately).
 */
export const boundaryProblem = (content: string | null | undefined): string | undefined =>
    content?.trim() ? checkWKTPolygon(content, { allowMultiPolygon: true }).problem : undefined;

const useWKTPolygonValidator = () => {
    const [severity, setSeverity] = useState<'info' | 'success' | 'error'>('info');
    const [polygonErrorMessage, setPolygonErrorMessage] = useState<string | null>(null);
    const [wktContent, setWktContent] = useState<string | null>(null);

    const handleWKTInput = (content: string) => {
        const { wkt, problem } = checkWKTPolygon(content);
        setWktContent(wkt ?? null);
        setSeverity(wkt ? 'success' : 'error');
        setPolygonErrorMessage(problem ?? null);
    };

    /** Shows a problem found before the text could be checked, e.g. a file that is too large. */
    const showProblem = (problem: string) => {
        setWktContent(null);
        setSeverity('error');
        setPolygonErrorMessage(problem);
    };

    /** Back to the start, e.g. after the polygon was sent. */
    const reset = () => {
        setWktContent(null);
        setSeverity('info');
        setPolygonErrorMessage(null);
    };

    return { severity, polygonErrorMessage, wktContent, handleWKTInput, showProblem, reset };
};

export default useWKTPolygonValidator;
