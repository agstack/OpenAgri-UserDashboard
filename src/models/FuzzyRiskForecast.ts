export type RiskClass = 'Low' | 'Moderate' | 'High' | 'Critical' | 'Out of season';

export interface FuzzyRiskForecastRow {
    date: string;
    scientific_name: string;
    common_name: string;
    risk_score: number;
    risk_class: RiskClass | string;
    detail: string;
    /** The model that gave the risk (Pest and Disease versions from December 2026). */
    model_uuid?: string | null;
    model_version?: string | null;
}

export type FuzzyRiskForecastResponse = FuzzyRiskForecastRow[];
