import dayjs from 'dayjs';
import { describe, expect, it } from 'vitest';
import { FarmAnimalModel } from '@models/FarmAnimalModel';
import {
    EMPTY_ANIMAL_STAY,
    animalStayBody,
    animalStayFrom,
    animalStayProblems,
} from './FarmAnimals/AddFarmAnimal/AddFarmAnimal.types';
import {
    EMPTY_FERTILIZER_FORM,
    fertilizerBody,
    fertilizerFieldRequired,
    fertilizerProblems,
} from './Fertilizers/AddFertilizer/AddFertilizer.types';

describe("an animal's entry and leaving dates and previous owner", () => {
    it('may all be left empty, which sends null', () => {
        expect(animalStayProblems(EMPTY_ANIMAL_STAY)).toEqual({});
        expect(animalStayBody(EMPTY_ANIMAL_STAY)).toEqual({ entryDate: null, leavingDate: null, previousOwner: null });
    });

    it('are sent as dates and trimmed text', () => {
        const stay = { entryDate: dayjs('2022-07-28'), leavingDate: dayjs('2024-06-15'), previousOwner: ' FR 56 127 ' };
        expect(animalStayProblems(stay)).toEqual({});
        expect(animalStayBody(stay)).toEqual({
            entryDate: '2022-07-28',
            leavingDate: '2024-06-15',
            previousOwner: 'FR 56 127',
        });
    });

    it('refuse a leaving date before the entry date, as Farm Calendar does', () => {
        const stay = { ...EMPTY_ANIMAL_STAY, entryDate: dayjs('2024-04-22'), leavingDate: dayjs('2024-04-21') };
        expect(animalStayProblems(stay).leavingDate).toBe("Can't be before the entry date.");
        expect(animalStayProblems({ ...stay, leavingDate: dayjs('2024-04-22') })).toEqual({});
    });

    it('refuse an invalid date and a previous owner over 255 characters', () => {
        const problems = animalStayProblems({
            entryDate: dayjs('not a date'),
            leavingDate: null,
            previousOwner: 'x'.repeat(256),
        });
        expect(Object.keys(problems).sort()).toEqual(['entryDate', 'previousOwner']);
    });

    it('are read from a stored animal, also from one without them (older Farm Calendar)', () => {
        const stored = { entryDate: '2022-07-28', leavingDate: null, previousOwner: 'Farm X' } as FarmAnimalModel;
        const stay = animalStayFrom(stored);
        expect(stay.entryDate?.format('YYYY-MM-DD')).toBe('2022-07-28');
        expect(stay.leavingDate).toBeNull();
        expect(stay.previousOwner).toBe('Farm X');
        expect(animalStayFrom({} as FarmAnimalModel)).toEqual(EMPTY_ANIMAL_STAY);
    });
});

describe("a fertiliser's nutrient concentration", () => {
    const filled = {
        ...EMPTY_FERTILIZER_FORM,
        hasCommercialName: 'Nitrabor',
        hasCost: '32',
        isPricePer: 'bag 25 kg',
        hasActiveSubstance: 'Calcium nitrate',
        isTargetedTowards: 'Vegetables',
    };

    it('is required by older Farm Calendar versions', () => {
        expect(fertilizerFieldRequired('hasNutrientConcentration')).toBe(true);
        expect(fertilizerProblems(filled, true).missing).toEqual({ hasNutrientConcentration: 'Required.' });
    });

    it('may be left empty with newer ones, and is then sent empty', () => {
        expect(fertilizerFieldRequired('hasNutrientConcentration', true)).toBe(false);
        expect(fertilizerFieldRequired('hasCommercialName', true)).toBe(true);
        expect(fertilizerProblems(filled, true, undefined, true).ok).toBe(true);
        expect(fertilizerBody(filled, true).hasNutrientConcentration).toBe('');
    });

    it('is still checked when given', () => {
        const problems = fertilizerProblems({ ...filled, hasNutrientConcentration: 'banana' }, true, undefined, true);
        expect(problems.invalid.hasNutrientConcentration).toMatch(/N-P-K/);
    });
});
