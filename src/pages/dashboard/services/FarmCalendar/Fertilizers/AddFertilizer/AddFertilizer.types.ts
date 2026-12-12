import { FertilizerModel } from '@models/Fertilizer';
import { priceUnitProblem } from '@data/treatmentLists';
import { maxLengthProblem, normaliseNumber, numberProblem, problemsOf, requiredProblem } from '@utils/formValidation';
import useApiFields from '@hooks/useApiFields';

export interface AddFertilizerProps {
    onAction?: () => void;
}

/** What the fertiliser form holds. Numbers stay as the typed text until they are sent. */
export interface FertilizerFormValues {
    hasCommercialName: string;
    description: string;
    hasCost: string;
    isPricePer: string;
    hasActiveSubstance: string;
    isTargetedTowards: string;
    hasNutrientConcentration: string;
}

export type FertilizerField = keyof FertilizerFormValues;

export interface FertilizerBody {
    hasCommercialName: string;
    description: string | null;
    hasCost: string;
    isPricePer: string;
    hasActiveSubstance: string;
    isTargetedTowards: string;
    hasNutrientConcentration: string;
}

export const EMPTY_FERTILIZER_FORM: FertilizerFormValues = {
    hasCommercialName: '',
    description: '',
    hasCost: '',
    isPricePer: '',
    hasActiveSubstance: '',
    isTargetedTowards: '',
    hasNutrientConcentration: '',
};

export const FERTILIZER_REQUIRED_KEYS = new Set<FertilizerField>([
    'hasCommercialName',
    'hasActiveSubstance',
    'isTargetedTowards',
    'hasNutrientConcentration',
    'hasCost',
    'isPricePer',
]);

export const NPK_HINT = 'N-P-K, e.g. 15-2-15 or 15-15-15 + 10 SO3';

/** Whether the Farm Calendar in use lets the nutrient concentration be left empty (versions from December 2026). */
export const useNpkOptional = (): boolean => useApiFields('Fertilizers')?.hasNutrientConcentration?.required === false;

/** Whether a field must be filled in; the concentration only for Farm Calendar versions that need it. */
export const fertilizerFieldRequired = (k: FertilizerField, npkOptional = false) =>
    FERTILIZER_REQUIRED_KEYS.has(k) && !(npkOptional && k === 'hasNutrientConcentration');

// N-P-K as on the bag, optionally followed by other nutrients ("+ 10 SO3", "+ 2MgO", "+ 10%"), decimals
// with a point or a comma. Farm Calendar checks new and changed values with the same rule.
const NUMBER = '[0-9]+(?:[.,][0-9]+)?';
const NPK_PATTERN = new RegExp(
    `^${NUMBER}\\s*-\\s*${NUMBER}\\s*-\\s*${NUMBER}(?:\\s*\\+\\s*${NUMBER}\\s*%?\\s*(?:[A-Za-z][A-Za-z0-9]*)?)*$`,
);

const npkProblem = (value: string): string | undefined => {
    const text = value.trim();
    return text && !NPK_PATTERN.test(text)
        ? 'Use the N-P-K form, e.g. 15-2-15, optionally followed by other nutrients such as + 10 SO3.'
        : undefined;
};

/**
 * Limits mirror Farm Calendar: name at most 100 characters, other texts 255, cost DecimalField(10, 2).
 * Newer Farm Calendar versions take the nutrient concentration as text in N-P-K form (`npkText`); older
 * ones as a number, DecimalField(5, 2). "Price per" must name a unit, not a price. The N-P-K form and
 * the unit are checked only for a new or changed value (`saved` holds the stored values), so a
 * fertiliser saved earlier, e.g. with "20.00" as concentration or "1.58" as unit, can still be edited.
 * With `npkOptional` (newer Farm Calendar versions) the concentration may be left empty.
 */
export const fertilizerProblems = (
    v: FertilizerFormValues,
    npkText = false,
    saved?: FertilizerFormValues,
    npkOptional = false,
) => {
    const npkChanged = v.hasNutrientConcentration.trim() !== saved?.hasNutrientConcentration.trim();
    const unitChanged = v.isPricePer.trim() !== saved?.isPricePer.trim();
    const missing = problemsOf<FertilizerField>(
        Object.fromEntries(
            [...FERTILIZER_REQUIRED_KEYS]
                .filter((k) => fertilizerFieldRequired(k, npkOptional))
                .map((k) => [k, requiredProblem(v[k])]),
        ),
    );
    const invalid = problemsOf<FertilizerField>({
        hasCommercialName: maxLengthProblem(v.hasCommercialName, 100),
        hasActiveSubstance: maxLengthProblem(v.hasActiveSubstance, 255),
        isTargetedTowards: maxLengthProblem(v.isTargetedTowards, 255),
        isPricePer: maxLengthProblem(v.isPricePer, 255) ?? (unitChanged ? priceUnitProblem(v.isPricePer) : undefined),
        hasCost: numberProblem(v.hasCost, { min: 0, decimals: 2, maxDigits: 10 }),
        hasNutrientConcentration: npkText
            ? (maxLengthProblem(v.hasNutrientConcentration, 64) ??
              (npkChanged ? npkProblem(v.hasNutrientConcentration) : undefined))
            : numberProblem(v.hasNutrientConcentration, { min: 0, decimals: 2, maxDigits: 5 }),
    });
    return { missing, invalid, ok: !Object.keys(missing).length && !Object.keys(invalid).length };
};

export const fertilizerBody = (v: FertilizerFormValues, npkText = false): FertilizerBody => ({
    hasCommercialName: v.hasCommercialName.trim(),
    description: v.description.trim() || null,
    hasCost: normaliseNumber(v.hasCost),
    isPricePer: v.isPricePer.trim(),
    hasActiveSubstance: v.hasActiveSubstance.trim(),
    isTargetedTowards: v.isTargetedTowards.trim(),
    hasNutrientConcentration: npkText ? v.hasNutrientConcentration.trim() : normaliseNumber(v.hasNutrientConcentration),
});

export const fertilizerFormFrom = (m: FertilizerModel): FertilizerFormValues => ({
    hasCommercialName: m.hasCommercialName ?? '',
    description: m.description ?? '',
    hasCost: m.hasCost != null ? String(m.hasCost) : '',
    isPricePer: m.isPricePer ?? '',
    hasActiveSubstance: m.hasActiveSubstance ?? '',
    isTargetedTowards: m.isTargetedTowards ?? '',
    hasNutrientConcentration: m.hasNutrientConcentration != null ? String(m.hasNutrientConcentration) : '',
});
