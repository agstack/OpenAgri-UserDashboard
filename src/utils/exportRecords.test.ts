import { afterEach, describe, expect, it, vi } from 'vitest';
import dayjs from 'dayjs';

const fetchWithSession = vi.fn();
vi.mock('./sessionFetch', () => ({ fetchWithSession: (...args: unknown[]) => fetchWithSession(...args) }));
vi.mock('./apiUrl', () => ({ getApiUrl: () => 'https://gk.example/api/' }));

import { animalRecords, compostRecords, fieldNotebookRecords, irrigationRecords, jsonFileName } from './exportRecords';
import { FIELD_NOTEBOOK_SECTIONS } from './reportPrecheck';

const PARCEL = { '@id': 'urn:farmcalendar:FarmParcel:p-1', identifier: 'North field' };
const FROM = dayjs('2026-05-01');
const TO = dayjs('2026-09-30');

/** Answers each request from a table keyed by the path after the API root (query string included). */
const answers = (table: Record<string, unknown>) => {
    fetchWithSession.mockImplementation(async (url: string) => {
        const path = url.replace('https://gk.example/api/proxy/farmcalendar/api/v1/', '');
        const body = table[path];
        if (body === undefined) throw new Error(`unexpected request ${path}`);
        return { ok: true, status: 200, json: async () => body };
    });
};
const asked = () =>
    fetchWithSession.mock.calls.map((c) =>
        (c[0] as string).replace('https://gk.example/api/proxy/farmcalendar/api/v1/', ''),
    );

afterEach(() => fetchWithSession.mockReset());

describe('jsonFileName', () => {
    it('names the file by the kind, the parcel and the period', () => {
        expect(jsonFileName('field-notebook', PARCEL, FROM, TO)).toBe(
            'field-notebook-north-field-2026-05-01-to-2026-09-30.json',
        );
        expect(jsonFileName('irrigation', PARCEL, null, null)).toBe('irrigation-north-field.json');
        expect(jsonFileName('animals', { '@id': 'urn:farmcalendar:FarmParcel:p-1' }, FROM, null)).toBe(
            'animals-p-1-2026-05-01.json',
        );
    });
});

describe('fieldNotebookRecords', () => {
    it('reads one list per ticked section with the parcel and the period, To as the last moment of its day', async () => {
        const period = 'parcel=p-1&fromDate=2026-05-01&toDate=2026-09-30T23%3A59%3A59.999999';
        answers({
            [`IrrigationOperations/?format=json&${period}`]: [{ '@id': 'i1' }],
            [`Observations/?format=json&${period}`]: { results: [{ '@id': 'o1' }, { '@id': 'o2' }] },
        });
        const data = await fieldNotebookRecords(
            't',
            PARCEL,
            [FIELD_NOTEBOOK_SECTIONS.irrigation, FIELD_NOTEBOOK_SECTIONS.observations],
            FROM,
            TO,
        );
        expect(data).toEqual({
            parcel: PARCEL,
            period: { from: '2026-05-01', to: '2026-09-30' },
            irrigation: [{ '@id': 'i1' }],
            observations: [{ '@id': 'o1' }, { '@id': 'o2' }],
        });
    });

    it('says which list could not be read', async () => {
        fetchWithSession.mockResolvedValue({ ok: false, status: 503, json: async () => ({}) });
        await expect(
            fieldNotebookRecords('t', PARCEL, [FIELD_NOTEBOOK_SECTIONS.irrigation], null, null),
        ).rejects.toThrow("Couldn't read IrrigationOperations from Farm Calendar.");
    });
});

describe('irrigationRecords', () => {
    it("gives one operation, or the parcel's operations in the period", async () => {
        answers({
            'IrrigationOperations/op-7/?format=json': { '@id': 'urn:x:op-7' },
            'IrrigationOperations/?format=json&parcel=p-1&fromDate=2026-05-01&toDate=2026-09-30T23%3A59%3A59.999999': [
                { '@id': 'a' },
            ],
        });
        expect(await irrigationRecords('t', PARCEL, FROM, TO, 'op-7')).toEqual({
            parcel: PARCEL,
            operation: { '@id': 'urn:x:op-7' },
        });
        expect(await irrigationRecords('t', PARCEL, FROM, TO)).toEqual({
            parcel: PARCEL,
            period: { from: '2026-05-01', to: '2026-09-30' },
            irrigation: [{ '@id': 'a' }],
        });
    });
});

describe('compostRecords', () => {
    it('reads the operation and what was recorded under it in the period', async () => {
        const period = '?format=json&fromDate=2026-05-01&toDate=2026-09-30T23%3A59%3A59.999999';
        answers({
            'CompostOperations/c-1/?format=json': { '@id': 'urn:x:c-1' },
            [`CompostOperations/c-1/Observations/${period}`]: [{ '@id': 'o' }],
            [`CompostOperations/c-1/AddRawMaterialOperations/${period}`]: [{ '@id': 'm' }],
            [`CompostOperations/c-1/IrrigationOperations/${period}`]: [],
            [`CompostOperations/c-1/CompostTurningOperations/${period}`]: [{ '@id': 't1' }, { '@id': 't2' }],
        });
        const data = await compostRecords('t', PARCEL, 'c-1', FROM, TO);
        expect(data.operation).toEqual({ '@id': 'urn:x:c-1' });
        expect(data.observations).toHaveLength(1);
        expect(data.materials).toHaveLength(1);
        expect(data.irrigations).toEqual([]);
        expect(data.turnings).toHaveLength(2);
    });
});

describe('animalRecords', () => {
    it("lists the animals with their activities, a milk recording once with its milk values, and the herd's own", async () => {
        const period = 'fromDate=2026-05-01&toDate=2026-09-30T23%3A59%3A59.999999';
        answers({
            'FarmAnimals/?format=json&parcel=p-1': [{ '@id': 'urn:farmcalendar:FarmAnimal:a1' }],
            [`AnimalActivities/?format=json&animal=a1&${period}`]: [
                { '@id': 'urn:farmcalendar:AnimalActivity:x1', title: 'Vaccination' },
                { '@id': 'urn:farmcalendar:AnimalActivity:x2', title: 'Milk record' },
            ],
            [`AnimalLactatingActivities/?format=json&animal=a1&${period}`]: [
                {
                    '@id': 'urn:farmcalendar:AnimalLactatingActivity:x2',
                    title: 'Milk record',
                    hasMilkYield: { hasValue: 30 },
                },
            ],
            [`AnimalActivities/?format=json&parcel=p-1&${period}`]: [
                { '@id': 'urn:farmcalendar:AnimalActivity:h1', title: 'Vet visit' },
                { '@id': 'urn:farmcalendar:AnimalActivity:x1', hasAnimal: { '@id': 'urn:farmcalendar:FarmAnimal:a1' } },
            ],
        });
        const data = await animalRecords('t', PARCEL, FROM, TO);
        expect(data.animals).toHaveLength(1);
        expect((data.activities as { '@id': string }[]).map((a) => a['@id'])).toEqual([
            'urn:farmcalendar:AnimalActivity:x1',
            'urn:farmcalendar:AnimalLactatingActivity:x2',
        ]);
        expect(data.herd_activities).toEqual([{ '@id': 'urn:farmcalendar:AnimalActivity:h1', title: 'Vet visit' }]);
    });

    it('for one animal reads that animal only, with no herd activities', async () => {
        answers({
            'FarmAnimals/a9/?format=json': { '@id': 'urn:farmcalendar:FarmAnimal:a9' },
            'AnimalActivities/?format=json&animal=a9': [],
            'AnimalLactatingActivities/?format=json&animal=a9': [],
        });
        const data = await animalRecords('t', PARCEL, null, null, 'a9');
        expect(data.animals).toEqual([{ '@id': 'urn:farmcalendar:FarmAnimal:a9' }]);
        expect(data.herd_activities).toEqual([]);
        expect(asked()).not.toContain('AnimalActivities/?format=json&parcel=p-1');
    });
});
