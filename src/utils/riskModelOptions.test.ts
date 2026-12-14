import { describe, expect, it } from 'vitest';
import { ThreatModel } from '@models/ThreatModel';
import { riskModelOptions } from './riskModelOptions';

const model = (id: string, common: string, scientific: string, crop: string) =>
    ({ id, common_name: common, scientific_name: scientific, crop_id: crop }) as ThreatModel;

describe('the risk models as choices', () => {
    const crops = new Map([
        ['c1', 'Cherry'],
        ['c2', 'Apricot'],
        ['c3', 'Olive'],
    ]);
    const options = riskModelOptions(
        [
            model('a', 'Olive fly', 'Bactrocera oleae', 'c3'),
            model('b', 'Brown rot', 'Monilia spp', 'c1'),
            model('c', 'brown rot', 'Monilia spp', 'c2'),
            model('d', '', 'Venturia oleaginea', 'c3'),
        ],
        crops,
    );

    it('are in alphabetical order, regardless of capitals, then by crop', () => {
        expect(options.map((o) => o.label)).toEqual([
            'brown rot (Apricot)',
            'Brown rot (Cherry)',
            'Olive fly (Olive)',
            'Venturia oleaginea (Olive)',
        ]);
    });

    it('can be found by scientific name too', () => {
        expect(options.find((o) => o.id === 'a')?.searchText).toContain('Bactrocera oleae');
    });

    it('show just the name when the crop is unknown', () => {
        expect(riskModelOptions([model('x', 'Fire blight', 'Erwinia amylovora', 'gone')], crops)[0].label).toBe(
            'Fire blight',
        );
    });
});
