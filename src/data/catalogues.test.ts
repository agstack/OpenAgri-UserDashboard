import { describe, expect, it } from 'vitest';
import { capitalise, compareLabels, sortByLabel } from '@utils/text';
import { ANIMAL_GROUPS, SPECIES_CATALOGUE, catalogueSpecies, normaliseAnimalName } from './animalCatalogue';
import { BBCH_STAGES, CROP_CATALOGUE, CROP_GROUPS, catalogueCrop, normaliseCropName } from './cropCatalogue';

describe('crop catalogue', () => {
    it('finds a crop by name, without case or extra spaces', () => {
        const potato = catalogueCrop('  POTATO ');
        expect(potato?.name).toBe('Potato');
        expect(catalogueCrop('Unknown crop')).toBeUndefined();
        expect(normaliseCropName('  Sugar   Beet ')).toBe('sugar beet');
    });

    it('has each crop once, in a known group, with sensible crop coefficients', () => {
        const names = CROP_CATALOGUE.map((c) => normaliseCropName(c.name));
        expect(new Set(names).size).toBe(names.length);
        for (const crop of CROP_CATALOGUE) {
            expect(CROP_GROUPS, crop.name).toContain(crop.group);
            for (const kc of crop.kc ?? []) {
                expect(kc, crop.name).toBeGreaterThan(0);
                expect(kc, crop.name).toBeLessThanOrEqual(1.5);
            }
        }
    });

    it('stores growth stages as BBCH codes, each once', () => {
        const codes = BBCH_STAGES.map((s) => s.code);
        expect(new Set(codes).size).toBe(codes.length);
        for (const code of codes) expect(code).toMatch(/^BBCH \d{2}$/);
    });
});

describe('animal catalogue', () => {
    it('finds a species by name, scientific name or an everyday word', () => {
        const cattle = SPECIES_CATALOGUE.find((s) => s.name === 'Cattle');
        expect(cattle).toBeDefined();
        expect(catalogueSpecies('cattle')).toBe(cattle);
        expect(catalogueSpecies(cattle?.scientific ?? '')).toBe(cattle);
        for (const alias of cattle?.aliases ?? []) expect(catalogueSpecies(alias.toUpperCase())).toBe(cattle);
        expect(catalogueSpecies('')).toBeUndefined();
        expect(catalogueSpecies('unicorn')).toBeUndefined();
    });

    it('has each species once, in a known group', () => {
        const names = SPECIES_CATALOGUE.map((s) => normaliseAnimalName(s.name));
        expect(new Set(names).size).toBe(names.length);
        for (const species of SPECIES_CATALOGUE) expect(ANIMAL_GROUPS, species.name).toContain(species.group);
    });
});

describe('capitalise', () => {
    it('capitalises the first letter for display only', () => {
        expect(capitalise('  potato ')).toBe('Potato');
        expect(capitalise('élan')).toBe('Élan');
        expect(capitalise(null)).toBe('');
    });
});

describe('sorting the options of a list', () => {
    it('ignores capitals and accents, so names stay where the reader looks for them', () => {
        expect(['Olive fruit fly', 'codling moth', 'Élan'].sort(compareLabels)).toEqual([
            'codling moth',
            'Élan',
            'Olive fruit fly',
        ]);
    });

    it('counts numbers in a name as numbers', () => {
        expect(['FL-10 Meersen', 'FL-2 Hoogveld'].sort(compareLabels)).toEqual(['FL-2 Hoogveld', 'FL-10 Meersen']);
    });

    it('sorts by the label the reader sees and leaves the given list alone', () => {
        const pests = [{ name: 'Tomato leaf miner' }, { name: 'Codling moth' }];
        expect(sortByLabel(pests, (p) => p.name).map((p) => p.name)).toEqual(['Codling moth', 'Tomato leaf miner']);
        expect(pests[0].name).toBe('Tomato leaf miner');
    });
});
