import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';
import { FarmModel } from '@models/Farm';
import { FarmParcelModel } from '@models/FarmParcel';
import { farmFormatProblems, requiredFarmKeys, valueAt } from './farmFields';
import { coordinateText, parcelProblems, requiredParcelKeys } from './parcelFields';

const BOUNDARY = 'POLYGON ((3.03 50.95, 3.04 50.95, 3.04 50.96, 3.03 50.95))';

const parcel = (fields: Partial<Record<string, unknown>> = {}) =>
    ({
        identifier: 'FL-01 Kouter',
        category: 'Arable',
        inRegion: '',
        hasToponym: '',
        area: '21600',
        hasIrrigationFlow: '',
        depiction: '',
        hasGeometry: { asWKT: BOUNDARY },
        ...fields,
    }) as unknown as FarmParcelModel;

const noDates = { validFrom: null, validTo: null };
const coords = { lat: '50.955', long: '3.035' };

describe('parcelProblems', () => {
    it('finds nothing wrong with a complete parcel', () => {
        expect(parcelProblems(parcel(), { validFrom: dayjs('2026-01-01'), validTo: null }, coords)).toEqual({});
        expect(parcelProblems(undefined, noDates, { lat: '', long: '' })).toEqual({});
    });

    it('checks lengths, amounts, addresses and the boundary', () => {
        const problems = parcelProblems(
            parcel({
                identifier: 'x'.repeat(256),
                category: 'y'.repeat(51),
                area: '-5',
                hasIrrigationFlow: '1.234',
                depiction: 'ftp://example.org/p.png',
                hasGeometry: { asWKT: 'POLYGON ((0 0, 1 0, 1 1, 0 1))' },
            }),
            noDates,
            coords,
        );
        expect(problems).toEqual({
            identifier: 'Use at most 255 characters (now 256).',
            category: 'Use at most 50 characters (now 51).',
            area: "Can't be negative.",
            hasIrrigationFlow: 'Use at most 2 decimal places.',
            depiction: 'Enter a web address starting with http:// or https://.',
            'hasGeometry.asWKT': 'The outline is not closed: the last point must be the same as the first (0 0).',
        });
    });

    it('checks coordinates: on the earth, with at most 14 decimals', () => {
        expect(parcelProblems(parcel(), noDates, { lat: '91', long: '3' })).toEqual({
            'location.lat': 'Must be 90 or less.',
        });
        expect(parcelProblems(parcel(), noDates, { lat: '50', long: '3.123456789012345' })).toEqual({
            'location.long': 'Use at most 14 decimal places.',
        });
    });

    it('checks the dates: readable, and the end not before the start', () => {
        expect(
            parcelProblems(parcel(), { validFrom: dayjs('2026-05-02'), validTo: dayjs('2026-05-01') }, coords),
        ).toEqual({
            validTo: 'Must be on or after the start date.',
        });
        expect(parcelProblems(parcel(), { validFrom: dayjs('nonsense'), validTo: null }, coords)).toEqual({
            validFrom: 'Enter a full date and time.',
        });
    });

    it('asks for the details only where Farm Calendar requires them', () => {
        expect(requiredParcelKeys(true).has('validFrom')).toBe(false);
        expect(requiredParcelKeys(false).has('validFrom')).toBe(true);
        expect(requiredParcelKeys(true).has('hasGeometry.asWKT')).toBe(true);
    });

    it('rounds map coordinates to 8 decimals, without trailing zeros', () => {
        expect(coordinateText(50.95512345678912)).toBe('50.95512346');
        expect(coordinateText(3.5)).toBe('3.5');
        expect(coordinateText(4)).toBe('4');
    });
});

describe('farm fields', () => {
    const farm = (fields: Partial<Record<string, unknown>> = {}) =>
        ({
            name: 'Hooglede Dairy Farm',
            telephone: '+32 51 12 34 56',
            vatID: 'BE 0123.456.789',
            contactPerson: { firstname: 'An', lastname: 'Vandenberghe' },
            address: { municipality: 'Hooglede' },
            ...fields,
        }) as unknown as FarmModel;

    it('reads nested values by their path', () => {
        expect(valueAt(farm(), 'contactPerson.firstname')).toBe('An');
        expect(valueAt(farm(), 'address.community')).toBe('');
        expect(valueAt(undefined, 'name')).toBe('');
    });

    it('asks only for the name where Farm Calendar allows it', () => {
        expect([...requiredFarmKeys(true)]).toEqual(['name']);
        expect(requiredFarmKeys(false).size).toBe(13);
    });

    it('checks lengths and the phone and VAT ID formats of new values', () => {
        expect(farmFormatProblems(farm())).toEqual({});
        expect(farmFormatProblems(farm({ telephone: 'call me', vatID: 'BE#1', name: 'n'.repeat(256) }))).toEqual({
            name: 'Use at most 255 characters (now 256).',
            telephone: 'Use only digits, spaces, brackets, dashes or dots, with an optional + at the start.',
            vatID: 'Use only letters, digits, spaces, dots and dashes.',
        });
        expect(farmFormatProblems(farm({ telephone: '12345' })).telephone).toBe(
            'Enter a phone number with 6 to 15 digits.',
        );
        expect(farmFormatProblems(farm({ telephone: '1'.repeat(21) })).telephone).toBe(
            'Use at most 20 characters (now 21).',
        );
    });

    it('lets a farm saved earlier keep an old phone number or VAT ID', () => {
        const saved = farm({ telephone: 'call me', vatID: 'BE#1' });
        expect(farmFormatProblems(farm({ telephone: ' call me ', vatID: 'BE#1' }), saved)).toEqual({});
    });
});
