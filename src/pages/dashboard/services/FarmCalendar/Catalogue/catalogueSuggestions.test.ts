import { describe, expect, it } from 'vitest';
import {
    CatalogueEntry,
    countOf,
    entriesOf,
    entryId,
    findSameName,
    nameLookupUrl,
    nameSuggestions,
    needsNameLookup,
    sameText,
    searchUrl,
    supportFrom,
    valueSuggestions,
} from './catalogueSuggestions';

const entry = (id: string, name: string, substance = '', target = ''): CatalogueEntry =>
    ({
        '@id': `urn:farmcalendar:Pesticide:${id}`,
        hasCommercialName: name,
        hasActiveSubstance: substance,
        isTargetedTowards: target,
    }) as CatalogueEntry;

describe('reading catalogue answers', () => {
    it('reads a page and a plain list alike', () => {
        const page = { count: 120, results: [entry('1', 'Banjo')] };
        expect(entriesOf(page)).toEqual(page.results);
        expect(countOf(page)).toBe(120);
        expect(entriesOf([entry('1', 'Banjo'), entry('2', 'Ridomil')])).toHaveLength(2);
        expect(countOf([entry('1', 'Banjo')])).toBe(1);
        expect(entriesOf(undefined)).toEqual([]);
        expect(countOf({ detail: 'Not found.' })).toBe(0);
    });

    it('builds the search and name addresses', () => {
        expect(searchUrl('proxy/farmcalendar/api/v1/Pesticides/', 'copper oxy')).toBe(
            'proxy/farmcalendar/api/v1/Pesticides/?format=json&search=copper%20oxy&page_size=50',
        );
        expect(nameLookupUrl('proxy/farmcalendar/api/v1/Pesticides/', 'Banjo & Co')).toBe(
            'proxy/farmcalendar/api/v1/Pesticides/?format=json&name=Banjo%20%26%20Co&page_size=1',
        );
    });

    it('tells what the Farm Calendar in use can do from its first answer', () => {
        expect(supportFrom({ count: 1, results: [] }, 'Banjo')).toBe('search');
        expect(supportFrom([entry('1', 'Banjo')], 'Banjo')).toBe('name-only');
        expect(supportFrom([], 'Banjo')).toBe('name-only');
        expect(supportFrom([entry('1', 'Banjo'), entry('2', 'Ridomil')], 'Banjo')).toBe('none');
        expect(supportFrom({ detail: 'error' }, 'Banjo')).toBeUndefined();
    });
});

describe('names', () => {
    it('compares without case or extra spaces', () => {
        expect(sameText('  Banjo   500 SC ', 'banjo 500 sc')).toBe(true);
        expect(sameText(null, '')).toBe(true);
        expect(sameText('Banjo', 'Banjo 500')).toBe(false);
    });

    it('finds an entry with the same name, leaving out the one being edited', () => {
        const entries = [entry('1', 'Banjo'), entry('2', 'BANJO ')];
        expect(entryId(entries[0])).toBe('1');
        expect(findSameName(entries, 'banjo')).toBe(entries[0]);
        expect(findSameName(entries, 'banjo', '1')).toBe(entries[1]);
        expect(findSameName(entries, '  ')).toBeUndefined();
    });

    it('looks the name up only when a search might have missed it', () => {
        const found = { term: 'Banjo', count: 80, entries: [entry('1', 'Banjo Forte')] };
        expect(needsNameLookup('name-only', null, 'Banjo')).toBe(true);
        expect(needsNameLookup('search', found, 'Banjo')).toBe(true);
        expect(needsNameLookup('search', { ...found, count: 1 }, 'Banjo')).toBe(false);
        expect(needsNameLookup('search', { ...found, entries: [entry('2', 'banjo')] }, 'Banjo')).toBe(false);
        expect(needsNameLookup('search', found, 'Other')).toBe(false);
        expect(needsNameLookup('none', found, 'Banjo')).toBe(false);
    });
});

describe('suggestions', () => {
    it('offers each product once, with its active substances, alphabetically', () => {
        expect(
            nameSuggestions([
                entry('1', 'Ridomil', 'metalaxyl'),
                entry('2', 'Banjo', 'fluazinam'),
                entry('3', 'banjo ', 'Fluazinam'),
                entry('4', 'Banjo', 'copper'),
                entry('5', '  '),
            ]),
        ).toEqual([
            { label: 'Banjo', detail: 'fluazinam · copper' },
            { label: 'Ridomil', detail: 'metalaxyl' },
        ]);
    });

    it('offers values once, leaving out blanks and those already offered', () => {
        expect(
            valueSuggestions(['Downy mildew', 'downy  mildew', '', null, 'Aphids', 'Botrytis'], 'Targets', [
                'botrytis',
            ]),
        ).toEqual([
            { label: 'Aphids', group: 'Targets' },
            { label: 'Downy mildew', group: 'Targets' },
        ]);
        expect(valueSuggestions(['b', 'a'])).toEqual([{ label: 'a' }, { label: 'b' }]);
    });
});
