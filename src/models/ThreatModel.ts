import { ModelSource, ValidationStatus } from '@utils/modelSource';

export type RiskLevel = 'low' | 'moderate' | 'high' | 'critical';

export const RISK_LEVELS: RiskLevel[] = ['low', 'moderate', 'high', 'critical'];

// Shown with a capital, like the risk forecast's levels; the service stores them in lower case.
export const RISK_LEVEL_LABELS: Record<RiskLevel, string> = {
    low: 'Low',
    moderate: 'Moderate',
    high: 'High',
    critical: 'Critical',
};

export interface BioParams {
    t_base?: number | null;
    t_lethal_min?: number | null;
    t_lethal_max?: number | null;
    t_optimal_min?: number | null;
    t_optimal_max?: number | null;
    min_streak?: number | null;
    pheno_frac_lo?: number | null;
    pheno_frac_hi?: number | null;
    pheno_frac_ref_gdd5?: number | null;
    pheno_lo?: number | null;
    pheno_hi?: number | null;
    min_wetness_hours_critical?: number | null;
    min_wetness_hours_high?: number | null;
}

export interface FuzzyRule {
    hum_lo?: number;
    hum_hi?: number;
    temp_lo?: number;
    temp_hi?: number;
    rain_min?: number;
    risk_level: RiskLevel;
    type?: string | null;
}

/** Set on the models of Agrobit's iAgro PDM package, which that package calculates (rules read-only here). */
export interface ThreatModelEngine {
    name: string;
    version?: string;
    crop?: string;
    pest_key?: string;
}

export interface ThreatModelDefinition {
    bio_params: BioParams;
    fuzzy_rules: FuzzyRule[];
    engine?: ThreatModelEngine;
}

/** A stored risk model, with where it comes from (author, citation, version, validation, model_uuid). */
export interface ThreatModel extends ModelSource {
    id: string;
    scientific_name: string;
    common_name: string;
    label: string | null;
    note: string | null;
    definition: ThreatModelDefinition;
    crop_id: string;
}

/** The service requires author and citation for a new model; the other source fields are optional. */
export interface ModelSourceBody {
    author: string;
    citation: string;
    version: string | null;
    license: string | null;
    validation_status: ValidationStatus;
    validation_note: string | null;
}

export interface ThreatModelCreate extends ModelSourceBody {
    scientific_name: string;
    common_name: string;
    label?: string | null;
    note?: string | null;
    definition: ThreatModelDefinition;
    crop_id: string;
}

export interface ThreatModelUpdate extends Partial<ModelSourceBody> {
    scientific_name?: string | null;
    common_name?: string | null;
    label?: string | null;
    note?: string | null;
    definition?: ThreatModelDefinition | null;
}
