import { MAX_UPLOAD_MB, maxLengthProblem, requiredProblem } from '@utils/formValidation';
import { DatasetRow } from '@models/SoilMoisture';

/** Longest dataset name the irrigation service accepts. */
export const DATASET_NAME_MAX = 64;
/**
 * Letters and digits (any script), spaces, _ and -, as the irrigation service allows: the name goes into
 * addresses such as .../dataset/{name}/analysis/, where ".", "#", "?", "%" or "/" would break them.
 */
const DATASET_NAME = /^[\p{L}\p{N}_ -]+$/u;
const NOT_IN_DATASET_NAME = /[^\p{L}\p{N}_ -]+/gu;
/** Addresses of the service under .../dataset/ that would answer instead of a dataset with this name. */
const RESERVED_DATASET_NAMES = ['weights', 'soil-types', 'soil-moisture'];

/**
 * A suggested dataset name for a file: its name without the extension, with characters a name can't have
 * replaced by "_" (e.g. "plot.v2.csv" gives "plot_v2"). Empty when nothing usable is left (e.g. ".csv").
 */
export const datasetNameFromFile = (fileName: string): string =>
    fileName
        .replace(/\.[^.]*$/, '')
        .replace(NOT_IN_DATASET_NAME, '_')
        .trim()
        .slice(0, DATASET_NAME_MAX)
        .trim();

/**
 * What is wrong with a dataset name, as the irrigation service checks it (after trimming).
 * "Required." only when showRequired is set (after a first attempt to send).
 */
export const datasetNameProblem = (name: string, showRequired: boolean): string | undefined => {
    const trimmed = name.trim();
    if (!trimmed) return showRequired ? requiredProblem(trimmed) : undefined;
    return (
        maxLengthProblem(trimmed, DATASET_NAME_MAX) ??
        (!DATASET_NAME.test(trimmed) ? 'Use only letters, digits, spaces, _ and -.' : undefined) ??
        (RESERVED_DATASET_NAMES.includes(trimmed.toLowerCase())
            ? `"${trimmed}" is used by the service itself; choose another name.`
            : undefined)
    );
};

type NumberKey = Exclude<keyof DatasetRow, 'dataset_id' | 'date'> & string;

interface ColumnRule {
    /** Name of the column in the example file. */
    example: string;
    /** The header cell must match this, so columns can't silently land in the wrong field. */
    header: RegExp;
    /** Plain description used in messages about a wrong header. */
    meaning: string;
    key: 'date' | NumberKey;
    min?: number;
    max?: number;
}

const depthColumn = (depth: number): ColumnRule => ({
    example: `Soil Moisture ${depth}cm (%)`,
    header: new RegExp(`(^|\\D)${depth}(\\D|$)`),
    meaning: `soil moisture at ${depth} cm`,
    key: `soil_moisture_${depth}` as NumberKey,
    min: 0,
    max: 100,
});

/** The columns the parser reads, in order, as in /examples/irrigation/example.csv. */
export const SOIL_MOISTURE_COLUMNS: ColumnRule[] = [
    { example: 'Date', header: /date|time/i, meaning: 'the date and time', key: 'date' },
    ...[10, 20, 30, 40, 50, 60].map(depthColumn),
    { example: 'Rain', header: /rain|precip/i, meaning: 'rain', key: 'rain', min: 0 },
    { example: 'Temperature (oC)', header: /temp/i, meaning: 'temperature', key: 'temperature', min: -90, max: 70 },
    { example: 'Humidity (%)', header: /hum|\brh\b/i, meaning: 'humidity', key: 'humidity', min: 0, max: 100 },
];

/** Largest file read at all. The data is sent as JSON, which is always bigger than the CSV it came from. */
/** Upload limit, shared with GateKeeper (see MAX_UPLOAD_MB). */
export const MAX_CSV_MB = MAX_UPLOAD_MB;
/** The prepared JSON is larger than the CSV, so it is checked against the same limit before sending. */
export const MAX_BODY_BYTES = MAX_UPLOAD_MB * 1024 * 1024;
/** How many problems are listed before "and N more". */
const SHOWN_PROBLEMS = 5;

const NUMBER = /^-?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/;
const DATE = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?(?:Z|[+-]\d{2}:?\d{2})?$/;

/** A date (and optional time) the irrigation service can read, e.g. 2024-09-20 or 2024-09-20 03:00:00. */
const isValidDate = (text: string) => {
    const m = DATE.exec(text);
    if (!m) return false;
    const [, year, month, day, hour = '0', minute = '0', second = '0'] = m;
    const date = new Date(Date.UTC(+year, +month - 1, +day));
    return (
        date.getUTCFullYear() === +year &&
        date.getUTCMonth() === +month - 1 &&
        date.getUTCDate() === +day &&
        +hour < 24 &&
        +minute < 60 &&
        +second < 60
    );
};

const unquote = (cell: string) =>
    cell
        .trim()
        .replace(/^"(.*)"$/, '$1')
        .trim();

export interface SoilMoistureParseResult {
    rows: DatasetRow[];
    /** Every problem found, in file order; empty when the rows can be sent. */
    problems: string[];
}

/**
 * Reads a soil moisture CSV laid out like the example file: a header row, then one row per reading with
 * date and time, soil moisture at 10-60 cm, rain, temperature and humidity. The time is sent as written;
 * the irrigation service stores it, so several readings a day are all kept. Files saved by a spreadsheet with ";" between
 * values and a decimal comma are read too. Nothing is guessed: a missing or non-numeric value is a problem,
 * never a 0. The rows' dataset_id is left empty: the dataset name is chosen in the form and added when sending.
 */
export const parseSoilMoistureCsv = (text: string): SoilMoistureParseResult => {
    const lines = text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
    const firstLine = lines.findIndex((line) => line.trim() !== '');
    if (firstLine === -1) return { rows: [], problems: ['The file is empty.'] };

    const header = lines[firstLine];
    const delimiter = header.includes(';') && !header.includes(',') ? ';' : ',';
    const split = (line: string) => {
        const cells = line.split(delimiter).map(unquote);
        while (cells.length > SOIL_MOISTURE_COLUMNS.length && cells[cells.length - 1] === '') cells.pop(); // trailing separators
        return cells;
    };

    const headerCells = split(header);
    const expected = SOIL_MOISTURE_COLUMNS.map((c) => c.example).join(', ');
    if (isValidDate(headerCells[0] ?? '')) {
        return { rows: [], problems: [`The first row should be the header (${expected}), but it holds data.`] };
    }
    if (headerCells.length !== SOIL_MOISTURE_COLUMNS.length) {
        return {
            rows: [],
            problems: [
                `The header has ${headerCells.length} column${headerCells.length === 1 ? '' : 's'}; ${SOIL_MOISTURE_COLUMNS.length} are needed, in this order: ${expected}.`,
            ],
        };
    }
    const misplaced = SOIL_MOISTURE_COLUMNS.findIndex((c, i) => !c.header.test(headerCells[i]));
    if (misplaced !== -1) {
        const c = SOIL_MOISTURE_COLUMNS[misplaced];
        return {
            rows: [],
            problems: [
                `Column ${misplaced + 1} of the header is "${headerCells[misplaced]}", but it should be ${c.meaning} ("${c.example}"). Use the column order of the example file.`,
            ],
        };
    }

    const rows: DatasetRow[] = [];
    const problems: string[] = [];
    lines.slice(firstLine + 1).forEach((line, i) => {
        if (line.trim() === '') return;
        const rowNumber = firstLine + i + 2; // as numbered in a spreadsheet, header included
        const cells = split(line);
        if (cells.length !== SOIL_MOISTURE_COLUMNS.length) {
            problems.push(
                `Row ${rowNumber} has ${cells.length} value${cells.length === 1 ? '' : 's'}; it should have ${SOIL_MOISTURE_COLUMNS.length}.`,
            );
            return;
        }

        const row = { dataset_id: '' } as DatasetRow;
        let rowOk = true;
        SOIL_MOISTURE_COLUMNS.forEach((c, col) => {
            const raw = cells[col];
            const where = `Row ${rowNumber}, column "${headerCells[col]}"`;
            if (raw === '') {
                problems.push(`${where} is empty.`);
                rowOk = false;
                return;
            }
            if (c.key === 'date') {
                if (!isValidDate(raw)) {
                    problems.push(`${where}: "${raw}" is not a date. Use the form 2024-09-20 03:00:00.`);
                    rowOk = false;
                }
                row.date = raw;
                return;
            }
            const text = delimiter === ';' ? raw.replace(',', '.') : raw;
            if (!NUMBER.test(text)) {
                problems.push(`${where}: "${raw}" is not a number.`);
                rowOk = false;
                return;
            }
            const value = Number(text);
            if ((c.min !== undefined && value < c.min) || (c.max !== undefined && value > c.max)) {
                const range = c.max === undefined ? `${c.min} or more` : `between ${c.min} and ${c.max}`;
                problems.push(`${where}: ${raw} is not possible; it must be ${range}.`);
                rowOk = false;
                return;
            }
            row[c.key] = value;
        });
        if (rowOk) rows.push(row);
    });

    if (!problems.length && !rows.length) problems.push('The file has a header but no data rows.');
    if (!problems.length) {
        // With room for the longest dataset name in every row, as it is added when sending.
        const bytes = new TextEncoder().encode(JSON.stringify(rows)).length + rows.length * DATASET_NAME_MAX;
        if (bytes > MAX_BODY_BYTES) {
            const rowsPerFile = Math.floor((rows.length * MAX_BODY_BYTES) / bytes);
            problems.push(
                `The data is too large to send at once (${(bytes / 1024 / 1024).toFixed(1)} MB once prepared; the limit is ${MAX_UPLOAD_MB} MB). Split the file into parts of at most ${rowsPerFile} rows.`,
            );
        }
    }
    return { rows: problems.length ? [] : rows, problems };
};

/** The first few problems, then how many more there are. */
export const summariseProblems = (problems: string[]): string[] =>
    problems.length > SHOWN_PROBLEMS
        ? [
              ...problems.slice(0, SHOWN_PROBLEMS),
              `…and ${problems.length - SHOWN_PROBLEMS} more problem${problems.length - SHOWN_PROBLEMS === 1 ? '' : 's'}.`,
          ]
        : problems;
