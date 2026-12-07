import { describe, expect, it } from 'vitest';
import { cropKey, cropWords, farmCropKeys } from './riskCrops';

describe('cropWords', () => {
    it('lower-cases, drops brackets and plurals', () => {
        expect(cropWords('Grapes (wine)')).toBe('grape');
        expect(cropWords('Sugar Beets')).toBe('sugar beet');
        expect(cropWords('Strawberries')).toBe('strawberry');
        expect(cropWords('Tomatoes')).toBe('tomato');
        expect(cropWords('Grass')).toBe('grass');
        expect(cropWords(null)).toBe('');
    });
});

describe('cropKey', () => {
    it("matches the two services' different names for one crop", () => {
        expect(cropKey('Grapes (wine)')).toBe('vineyard');
        expect(cropKey('Vineyard')).toBe('vineyard');
        expect(cropKey('Sugar Beets')).toBe('sugar beet');
        expect(cropKey('Sugar beet')).toBe('sugar beet');
        expect(cropKey('Corn')).toBe('maize');
        expect(cropKey('Solanum tuberosum')).toBe('potato');
    });

    it('lets the longest synonym win, so a sweet potato is not a potato', () => {
        expect(cropKey('Sweet potato')).toBe('sweet potato');
        expect(cropKey('Early potatoes')).toBe('potato');
        expect(cropKey('Durum wheat')).toBe('wheat');
    });

    it('keeps an unknown crop as its own words', () => {
        expect(cropKey('Quinoa')).toBe('quinoa');
        expect(cropKey('')).toBe('');
    });
});

describe('farmCropKeys', () => {
    it("uses the crop's name and species name", () => {
        expect([...farmCropKeys({ name: 'Wine grapes', cropSpecies: { name: 'Vitis vinifera' } })]).toEqual([
            'vineyard',
        ]);
        expect(farmCropKeys({ name: 'Field 3', cropSpecies: { name: 'Olive' } }).has('olive')).toBe(true);
    });

    it('copes with missing names', () => {
        expect([...farmCropKeys({})]).toEqual([]);
        expect([...farmCropKeys({ name: null, cropSpecies: null })]).toEqual([]);
    });
});
