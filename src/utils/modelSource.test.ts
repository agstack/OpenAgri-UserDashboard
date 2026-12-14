import { describe, expect, it } from 'vitest';
import {
    EMPTY_MODEL_SOURCE,
    citationLink,
    modelSourceBody,
    modelSourceFormFrom,
    modelSourceProblems,
    modelSourceSummary,
    VERIFIED_NOTE_HINT,
} from './modelSource';
import { modelsBehind } from './modelsBehind';
import { ThreatModel } from '@models/ThreatModel';
import { FuzzyRiskForecastRow } from '@models/FuzzyRiskForecast';

const AGROBIT = {
    author: 'Agrobit srl',
    citation: 'iAgro PDM 2.0, as adapted by VLF in May 2026. https://agrobit.ag/en/',
    version: '2.0',
    validation_status: 'unknown' as const,
};

describe('a model source in a form', () => {
    it('needs an author and a citation, but says so only once saving was tried', () => {
        expect(modelSourceProblems(EMPTY_MODEL_SOURCE, false)).toEqual({});
        expect(Object.keys(modelSourceProblems(EMPTY_MODEL_SOURCE, true)).sort()).toEqual(['author', 'citation']);
        expect(modelSourceProblems({ ...EMPTY_MODEL_SOURCE, author: '   ', citation: 'x' }, true).author).toBe(
            'Required.',
        );
    });

    it('keeps to the lengths the service takes', () => {
        const long = { ...EMPTY_MODEL_SOURCE, author: 'a'.repeat(201), citation: 'c', version: 'v'.repeat(31) };
        expect(Object.keys(modelSourceProblems(long, true)).sort()).toEqual(['author', 'version']);
    });

    it('is sent trimmed, with empty optional fields as null', () => {
        const body = modelSourceBody({ ...EMPTY_MODEL_SOURCE, author: ' Agrobit srl ', citation: ' A paper ' });
        expect(body).toEqual({
            author: 'Agrobit srl',
            citation: 'A paper',
            version: null,
            license: null,
            validation_status: 'unknown',
            validation_note: null,
        });
    });

    it('is read from a stored model, also from one without a source', () => {
        expect(modelSourceFormFrom(AGROBIT)).toMatchObject({ author: 'Agrobit srl', version: '2.0' });
        expect(modelSourceFormFrom({})).toEqual(EMPTY_MODEL_SOURCE);
    });
});

describe('a model source shown', () => {
    it('reads as one line', () => {
        expect(modelSourceSummary(AGROBIT)).toBe('Agrobit srl, version 2.0 · not field-validated');
        expect(modelSourceSummary({ author: 'VLF', validation_status: 'field_validated' })).toBe(
            'VLF · checked in the field',
        );
        expect(modelSourceSummary({})).toBeUndefined();
    });

    it("links the citation's web address", () => {
        expect(citationLink(AGROBIT.citation)).toBe('https://agrobit.ag/en/');
        expect(citationLink('Barrientos et al. (1998)')).toBeUndefined();
        expect(citationLink('(see https://doi.org/10.1/xyz).')).toBe('https://doi.org/10.1/xyz');
    });
});

describe('the models behind a risk forecast', () => {
    const olive = { id: 'a', model_uuid: 'u-olive', scientific_name: 'Bactrocera oleae', common_name: 'Olive fly' };
    const scab = { id: 'b', model_uuid: null, scientific_name: 'Venturia inaequalis', common_name: 'Apple scab' };
    const models = [olive, scab] as ThreatModel[];
    const row = (fields: Partial<FuzzyRiskForecastRow>) => ({ date: '2026-07-01', ...fields }) as FuzzyRiskForecastRow;

    it('are found by model_uuid, or by name from services that send none', () => {
        const rows = [
            row({ model_uuid: 'u-olive', scientific_name: 'renamed', common_name: 'renamed' }),
            row({ scientific_name: 'Venturia inaequalis', common_name: 'Apple scab' }),
            row({ scientific_name: 'Venturia inaequalis', common_name: 'Apple scab', date: '2026-07-02' }),
        ];
        expect(modelsBehind(rows, models).map((m) => m.id)).toEqual(['a', 'b']);
    });
});

describe('the higher validation levels', () => {
    const verified = {
        ...EMPTY_MODEL_SOURCE,
        author: 'A',
        citation: 'C',
        validation_status: 'field_validated' as const,
    };

    it('need a note saying who reviewed the model, or where and when it was checked', () => {
        expect(modelSourceProblems(verified, false).validation_note).toBe(VERIFIED_NOTE_HINT);
        expect(modelSourceProblems({ ...verified, validation_note: 'Trap counts, Messinia, 2027.' }, true)).toEqual({});
    });

    it('are not asked of the lower ones', () => {
        expect(modelSourceProblems({ ...verified, validation_status: 'literature' }, true)).toEqual({});
    });
});
