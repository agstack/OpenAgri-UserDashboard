import { FertilizerModel } from "@models/Fertilizer";
import { maxLengthProblem, normaliseNumber, numberProblem, problemsOf, requiredProblem } from "@utils/formValidation";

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

/**
 * Limits mirror Farm Calendar: name at most 100 characters, other texts 255, cost DecimalField(10, 2)
 * and nutrient concentration DecimalField(5, 2). The concentration is accepted as free text by the
 * API, so anything else ("10%", 1000) would make the server fail instead of answering with a reason.
 */
/**
 * Newer Farm Calendar versions take the nutrient concentration as text, so an N-P-K ratio such as
 * "15-2-15" fits; older ones take a number. `npkText` says which one is running.
 */
export const NPK_HINT = 'N-P-K, e.g. 15-2-15';

export const fertilizerProblems = (v: FertilizerFormValues, npkText = false) => {
    const missing = problemsOf<FertilizerField>(
        Object.fromEntries([...FERTILIZER_REQUIRED_KEYS].map(k => [k, requiredProblem(v[k])]))
    );
    const invalid = problemsOf<FertilizerField>({
        hasCommercialName: maxLengthProblem(v.hasCommercialName, 100),
        hasActiveSubstance: maxLengthProblem(v.hasActiveSubstance, 255),
        isTargetedTowards: maxLengthProblem(v.isTargetedTowards, 255),
        isPricePer: maxLengthProblem(v.isPricePer, 255),
        hasCost: numberProblem(v.hasCost, { min: 0, decimals: 2, maxDigits: 10 }),
        hasNutrientConcentration: npkText
            ? maxLengthProblem(v.hasNutrientConcentration, 64)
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
