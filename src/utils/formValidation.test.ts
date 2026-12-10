import { describe, expect, it } from 'vitest';
import {
    endBeforeStartProblem,
    failureMessage,
    fileSizeProblem,
    fileTypeProblem,
    latitudeProblem,
    longitudeProblem,
    maxLengthProblem,
    normaliseNumber,
    numberProblem,
    problemsOf,
    requiredProblem,
    urlProblem,
} from './formValidation';

const file = (name: string, megabytes: number) => ({ name, size: megabytes * 1024 * 1024 }) as File;

describe('requiredProblem', () => {
    it('flags empty values and spaces only', () => {
        for (const value of ['', '   ', null, undefined]) expect(requiredProblem(value)).toBe('Required.');
    });

    it('accepts any other value, zero included', () => {
        expect(requiredProblem('x')).toBeUndefined();
        expect(requiredProblem(0)).toBeUndefined();
    });

    it('uses the given message', () => {
        expect(requiredProblem('', 'Choose a farm.')).toBe('Choose a farm.');
    });
});

describe('maxLengthProblem', () => {
    it('counts the trimmed text, as it will be saved', () => {
        expect(maxLengthProblem('  abc  ', 3)).toBeUndefined();
        expect(maxLengthProblem('abcd', 3)).toBe('Use at most 3 characters (now 4).');
    });

    it('leaves blanks to requiredProblem', () => {
        expect(maxLengthProblem('', 3)).toBeUndefined();
        expect(maxLengthProblem(null, 3)).toBeUndefined();
    });
});

describe('numberProblem', () => {
    it('accepts numbers typed with a point or a comma, and blanks', () => {
        for (const value of ['12', '12.5', '12,5', '-3', '.5', '7.', 0, 4.25, '', null]) {
            expect(numberProblem(value), String(value)).toBeUndefined();
        }
    });

    it('refuses text that is not a number', () => {
        for (const value of ['abc', '1e5', '12a', '1.2.3', '--1', 'NaN']) {
            expect(numberProblem(value), value).toBe('Enter a number.');
        }
    });

    it('checks the lowest and highest value', () => {
        expect(numberProblem('-1', { min: 0 })).toBe("Can't be negative.");
        expect(numberProblem('4', { min: 5 })).toBe('Must be 5 or more.');
        expect(numberProblem('0', { min: 0, minExclusive: true })).toBe('Must be more than 0.');
        expect(numberProblem('101', { max: 100 })).toBe('Must be 100 or less.');
        expect(numberProblem('100', { max: 100, maxExclusive: true })).toBe('Must be less than 100.');
        expect(numberProblem('100', { max: 100 })).toBeUndefined();
    });

    it('checks decimal places, ignoring trailing zeros', () => {
        expect(numberProblem('1.25', { decimals: 1 })).toBe('Use at most 1 decimal place.');
        expect(numberProblem('1.255', { decimals: 2 })).toBe('Use at most 2 decimal places.');
        expect(numberProblem('1.5', { decimals: 0 })).toBe('Use a whole number.');
        expect(numberProblem('1.500', { decimals: 1 })).toBeUndefined();
    });

    it('checks the digits before the decimal point against max_digits', () => {
        const amount = { min: 0, decimals: 2, maxDigits: 15 };
        expect(numberProblem('9999999999999.99', amount)).toBeUndefined();
        expect(numberProblem('10000000000000', amount)).toBe('Must be less than 10000000000000.');
        expect(numberProblem('000123', amount)).toBeUndefined();
    });
});

describe('latitude and longitude', () => {
    it('stay within the earth', () => {
        expect(latitudeProblem('90')).toBeUndefined();
        expect(latitudeProblem('-90.5')).toBe('Must be -90 or more.');
        expect(longitudeProblem('180')).toBeUndefined();
        expect(longitudeProblem('180.1')).toBe('Must be 180 or less.');
    });
});

describe('endBeforeStartProblem', () => {
    it('flags an end before the start', () => {
        expect(endBeforeStartProblem('2026-05-02', '2026-05-01')).toBe('Must be on or after the start date.');
        expect(endBeforeStartProblem(new Date('2026-05-01'), new Date('2026-05-01'))).toBeUndefined();
    });

    it('ignores blanks and dates it cannot read', () => {
        expect(endBeforeStartProblem('', '2026-05-01')).toBeUndefined();
        expect(endBeforeStartProblem('not a date', '2026-05-01')).toBeUndefined();
    });
});

describe('urlProblem', () => {
    it('accepts web addresses only', () => {
        expect(urlProblem('https://example.org/a.png')).toBeUndefined();
        expect(urlProblem(' http://example.org ')).toBeUndefined();
        expect(urlProblem('ftp://example.org')).toBe('Enter a web address starting with http:// or https://.');
        expect(urlProblem('example.org')).toBe('Enter a web address starting with http:// or https://.');
        expect(urlProblem('')).toBeUndefined();
    });
});

describe('file checks', () => {
    it('refuse a file over the limit, with its size', () => {
        expect(fileSizeProblem(file('a.csv', 12.34), 10)).toBe('The file is 12.3 MB; the limit is 10 MB.');
        expect(fileSizeProblem(file('a.csv', 10), 10)).toBeUndefined();
        expect(fileSizeProblem(null, 10)).toBeUndefined();
    });

    it('refuse a file with another extension, whatever the case', () => {
        expect(fileTypeProblem(file('readings.CSV', 1), ['.csv'])).toBeUndefined();
        expect(fileTypeProblem(file('readings.xlsx', 1), ['.csv', '.txt'])).toBe('Choose a .csv or .txt file.');
        expect(fileTypeProblem(undefined, ['.csv'])).toBeUndefined();
    });
});

describe('failureMessage', () => {
    it("adds the error's own words when there are any", () => {
        expect(failureMessage("Couldn't save the farm.", new Error('Name already used.'))).toBe(
            "Couldn't save the farm. Name already used.",
        );
        expect(failureMessage("Couldn't save the farm.", new Error(''))).toBe("Couldn't save the farm.");
        expect(failureMessage("Couldn't save the farm.", 'not an error')).toBe("Couldn't save the farm.");
    });
});

describe('problemsOf and normaliseNumber', () => {
    it('keeps only the fields with a problem', () => {
        expect(problemsOf({ name: 'Required.', area: undefined, notes: '' })).toEqual({ name: 'Required.' });
    });

    it('turns a decimal comma into a point and trims', () => {
        expect(normaliseNumber(' 12,5 ')).toBe('12.5');
        expect(normaliseNumber(null)).toBe('');
        expect(normaliseNumber(7)).toBe('7');
    });
});
