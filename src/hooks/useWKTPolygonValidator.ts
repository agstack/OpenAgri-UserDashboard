import { useState } from "react";

export interface WKTPolygonCheck {
    /** The polygon in the standard form "POLYGON ((lon lat, ...), (...))", when it is valid. */
    wkt?: string;
    /** What is wrong, in plain words, when it is not. */
    problem?: string;
}

const EXAMPLE = 'POLYGON ((30 10, 40 40, 20 40, 10 20, 30 10))';
const NUMBER = /^-?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/;
/** POLYGON, then one or more bracketed rings separated by commas, all inside one more pair of brackets. */
const POLYGON = /^POLYGON\s*\(\s*(\([^()]*\)(?:\s*,\s*\([^()]*\))*)\s*\)$/i;

/** Twice the signed area of a ring (shoelace formula); 0 when all points lie on one line. */
const doubledArea = (ring: number[][]) =>
    ring.slice(0, -1).reduce((sum, [x1, y1], i) => {
        const [x2, y2] = ring[i + 1];
        return sum + (x1 * y2 - x2 * y1);
    }, 0);

/**
 * Checks text that should hold one WKT polygon, e.g. "POLYGON ((30 10, 40 40, 20 40, 30 10))".
 * Any letter case and spacing is accepted. Each point is "longitude latitude". Every ring
 * (the outline and any holes) needs at least 4 points, with the last point repeating the first.
 */
export const checkWKTPolygon = (content: string): WKTPolygonCheck => {
    const text = content.trim();
    if (!text) return { problem: 'Required.' };

    if (/^MULTIPOLYGON\b/i.test(text)) {
        return { problem: 'Only a single POLYGON is supported, not a MULTIPOLYGON.' };
    }
    if (!/^POLYGON\b/i.test(text)) {
        return { problem: `The text must start with POLYGON, e.g. ${EXAMPLE}` };
    }
    if (/^POLYGON\s+EMPTY$/i.test(text)) {
        return { problem: 'The polygon is empty. Add its points.' };
    }
    if (/^POLYGON\s*(Z|M|ZM)\b/i.test(text)) {
        return { problem: 'Use two numbers per point (longitude and latitude), without Z or M values.' };
    }
    const match = POLYGON.exec(text);
    if (!match) {
        return { problem: `Check the brackets: the points go inside double brackets, e.g. ${EXAMPLE}` };
    }

    const ringTexts = match[1].match(/\(([^()]*)\)/g) ?? [];
    const rings: string[][][] = [];
    for (const [r, ringText] of ringTexts.entries()) {
        const where = r === 0 ? 'the outline' : `hole ${r}`;
        const tokens = ringText.slice(1, -1).split(',').map(point => point.trim().split(/\s+/).filter(Boolean));
        const values: number[][] = [];

        for (const [p, point] of tokens.entries()) {
            const at = `Point ${p + 1} of ${where}`;
            if (point.length !== 2) {
                const shown = point.join(' ');
                return { problem: shown ? `${at} is "${shown}"; it should be two numbers: longitude and latitude.` : `${at} is missing. Check for an extra comma.` };
            }
            const notNumber = point.find(t => !NUMBER.test(t));
            if (notNumber) return { problem: `${at}: "${notNumber}" is not a number.` };

            const [lon, lat] = point.map(Number);
            if (lon < -180 || lon > 180) {
                return { problem: `${at} has longitude ${point[0]}; it must be between -180 and 180.` };
            }
            if (lat < -90 || lat > 90) {
                return { problem: `${at} has latitude ${point[1]}; it must be between -90 and 90. WKT lists longitude first, then latitude.` };
            }
            values.push([lon, lat]);
        }

        if (values.length < 4) {
            return { problem: `${where[0].toUpperCase()}${where.slice(1)} has ${values.length} point${values.length === 1 ? '' : 's'}; a closed polygon needs at least 4 (the last one repeats the first).` };
        }
        const [first, last] = [values[0], values[values.length - 1]];
        if (first[0] !== last[0] || first[1] !== last[1]) {
            return { problem: `${where[0].toUpperCase()}${where.slice(1)} is not closed: the last point must be the same as the first (${tokens[0].join(' ')}).` };
        }
        if (new Set(values.map(v => v.join(' '))).size < 3) {
            return { problem: `${where[0].toUpperCase()}${where.slice(1)} needs at least 3 different points.` };
        }
        if (doubledArea(values) === 0) {
            return { problem: `The points of ${where} lie on one line, so they don't enclose an area.` };
        }
        rings.push(tokens);
    }

    return { wkt: `POLYGON ((${rings.map(ring => ring.map(point => point.join(' ')).join(', ')).join('), (')}))` };
};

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
