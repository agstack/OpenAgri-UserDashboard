/**
 * Small, shared checks for form fields, so every form uses the same rules and words.
 * Each check returns a short message for the field's helper text, or undefined when the value is fine.
 * Limits should mirror the backend (Farm Calendar models and serializers) so a value the form accepts
 * is never rejected or crashes on the server.
 */

type Value = string | number | null | undefined;

/**
 * Largest upload the dashboard sends, in MB. It must equal GateKeeper's GATEKEEPER_MAX_UPLOAD_MB
 * (default 10): GateKeeper refuses larger request bodies before they reach a service.
 */
export const MAX_UPLOAD_MB = 10;

const isBlank = (value: Value) => value === null || value === undefined || String(value).trim() === '';

/** Empty (or only spaces) where a value is required. */
export const requiredProblem = (value: Value, message = 'Required.'): string | undefined =>
    isBlank(value) ? message : undefined;

/** Text longer than the database column allows. Counts the trimmed text, as it will be saved. */
export const maxLengthProblem = (value: Value, max: number): string | undefined =>
    !isBlank(value) && String(value).trim().length > max
        ? `Use at most ${max} characters (now ${String(value).trim().length}).`
        : undefined;

export interface NumberRules {
    min?: number;
    max?: number;
    /** Lowest value is not allowed itself (e.g. "more than 0"). */
    minExclusive?: boolean;
    maxExclusive?: boolean;
    /** Most digits after the decimal point; 0 means whole numbers only. */
    decimals?: number;
    /** Most digits in total, as in a database DecimalField(max_digits). */
    maxDigits?: number;
}

/**
 * A number typed as text or held as a number. Blank is fine here (combine with requiredProblem);
 * NaN, text, out-of-range values and too many decimals are not.
 */
export const numberProblem = (value: Value, rules: NumberRules = {}): string | undefined => {
    if (isBlank(value)) return undefined;
    const text = String(value).trim().replace(',', '.');
    if (!/^-?\d*\.?\d+$/.test(text) && !/^-?\d+\.?$/.test(text)) return 'Enter a number.';
    const n = Number(text);
    if (!Number.isFinite(n)) return 'Enter a number.';
    const { min, max, minExclusive, maxExclusive, decimals, maxDigits } = rules;
    if (min !== undefined && (minExclusive ? n <= min : n < min)) {
        return minExclusive
            ? `Must be more than ${min}.`
            : min === 0
              ? "Can't be negative."
              : `Must be ${min} or more.`;
    }
    if (max !== undefined && (maxExclusive ? n >= max : n > max)) {
        return maxExclusive ? `Must be less than ${max}.` : `Must be ${max} or less.`;
    }
    const [whole, fraction = ''] = text.replace('-', '').split('.');
    if (decimals !== undefined && fraction.replace(/0+$/, '').length > decimals) {
        return decimals === 0
            ? 'Use a whole number.'
            : `Use at most ${decimals} decimal place${decimals === 1 ? '' : 's'}.`;
    }
    if (maxDigits !== undefined && decimals !== undefined && whole.replace(/^0+/, '').length > maxDigits - decimals) {
        return `Must be less than ${10 ** (maxDigits - decimals)}.`;
    }
    return undefined;
};

/** Latitude in degrees. */
export const latitudeProblem = (value: Value): string | undefined => numberProblem(value, { min: -90, max: 90 });

/** Longitude in degrees. */
export const longitudeProblem = (value: Value): string | undefined => numberProblem(value, { min: -180, max: 180 });

/** An end date before its start date (both as anything dayjs or Date can read; blanks are ignored). */
export const endBeforeStartProblem = (start: Value | Date, end: Value | Date): string | undefined => {
    if (!start || !end) return undefined;
    const s = new Date(start as string).getTime();
    const e = new Date(end as string).getTime();
    if (Number.isNaN(s) || Number.isNaN(e)) return undefined;
    return e < s ? 'Must be on or after the start date.' : undefined;
};

/** A web address, when one is given. */
export const urlProblem = (value: Value): string | undefined => {
    if (isBlank(value)) return undefined;
    try {
        const url = new URL(String(value).trim());
        return url.protocol === 'http:' || url.protocol === 'https:'
            ? undefined
            : 'Enter a web address starting with http:// or https://.';
    } catch {
        return 'Enter a web address starting with http:// or https://.';
    }
};

/** A file too large to upload. */
export const fileSizeProblem = (file: File | null | undefined, maxMb: number): string | undefined =>
    file && file.size > maxMb * 1024 * 1024
        ? `The file is ${(file.size / 1024 / 1024).toFixed(1)} MB; the limit is ${maxMb} MB.`
        : undefined;

/** A file whose name does not end with one of the given extensions (e.g. ['.csv']). */
export const fileTypeProblem = (file: File | null | undefined, extensions: string[]): string | undefined =>
    file && !extensions.some((ext) => file.name.toLowerCase().endsWith(ext))
        ? `Choose a ${extensions.join(' or ')} file.`
        : undefined;

/** "Couldn't save the farm. <reason from the server>" for snackbars after a failed request. */
export const failureMessage = (what: string, error: unknown): string => {
    const reason = error instanceof Error && error.message ? ` ${error.message}` : '';
    return `${what}${reason}`;
};

/** Keeps only the defined messages; handy for "is anything wrong?" checks. */
export const problemsOf = <K extends string>(
    problems: Partial<Record<K, string | undefined>>,
): Partial<Record<K, string>> =>
    Object.fromEntries(Object.entries(problems).filter(([, v]) => Boolean(v))) as Partial<Record<K, string>>;

/** Text of a number as the server expects it: trimmed, with a decimal comma turned into a point. */
export const normaliseNumber = (value: Value): string => (isBlank(value) ? '' : String(value).trim().replace(',', '.'));
