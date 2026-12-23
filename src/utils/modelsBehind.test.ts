import { describe, expect, it } from 'vitest';

import { FuzzyRiskForecastRow } from '@models/FuzzyRiskForecast';
import { ThreatModel } from '@models/ThreatModel';
import { modelBehind, modelsBehind, rowKey } from './modelsBehind';

const row = (changes: Partial<FuzzyRiskForecastRow>): FuzzyRiskForecastRow => ({
    date: '2026-06-01',
    scientific_name: 'Plasmopara viticola',
    common_name: 'Downy mildew',
    risk_score: 0.4,
    risk_class: 'Moderate',
    detail: '',
    ...changes,
});
const model = (id: string, changes: Partial<ThreatModel>): ThreatModel =>
    ({ id, scientific_name: 'Plasmopara viticola', common_name: 'Downy mildew', ...changes }) as ThreatModel;

describe('rowKey', () => {
    it('keeps two models for one pest apart, and falls back to the names for older services', () => {
        const a = row({ model_uuid: 'uuid-a' });
        const b = row({ model_uuid: 'uuid-b' });
        const old = row({ model_uuid: null });
        expect(rowKey(a)).not.toBe(rowKey(b));
        expect(rowKey(old)).toBe('Plasmopara viticola::Downy mildew');
        expect(rowKey(row({ model_uuid: undefined }))).toBe(rowKey(old));
    });
});

describe('modelBehind', () => {
    const models = [model('m1', { model_uuid: 'uuid-a' }), model('m2', { model_uuid: 'uuid-b' })];

    it('finds the model by its uuid, so two models with one name are told apart', () => {
        expect(modelBehind(row({ model_uuid: 'uuid-b' }), models)?.id).toBe('m2');
        expect(
            modelsBehind([row({ model_uuid: 'uuid-a' }), row({ model_uuid: 'uuid-b' })], models).map((m) => m.id),
        ).toEqual(['m1', 'm2']);
    });

    it('falls back to the names for rows without a uuid', () => {
        expect(modelBehind(row({ model_uuid: null }), models)?.id).toBe('m1');
        expect(modelBehind(row({ model_uuid: null, common_name: 'Unknown pest' }), models)).toBeUndefined();
    });
});
