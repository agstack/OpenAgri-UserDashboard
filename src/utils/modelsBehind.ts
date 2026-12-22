import { FuzzyRiskForecastRow } from '@models/FuzzyRiskForecast';
import { ThreatModel } from '@models/ThreatModel';

/**
 * What tells one risk model's rows from another's: its model_uuid (Pest and Disease versions from December
 * 2026), else the pest's names. Two models for one pest (two authors, two versions) stay two rows and two
 * series, instead of merging into one by name.
 */
export const rowKey = (row: Pick<FuzzyRiskForecastRow, 'model_uuid' | 'scientific_name' | 'common_name'>): string =>
    row.model_uuid || `${row.scientific_name}::${row.common_name}`;

/** The risk model behind a row, by model_uuid or, for older services, by name; undefined when none is known. */
export const modelBehind = (row: FuzzyRiskForecastRow, models: ThreatModel[]): ThreatModel | undefined =>
    (row.model_uuid ? models.find((m) => m.model_uuid === row.model_uuid) : undefined) ??
    models.find((m) => m.scientific_name === row.scientific_name && m.common_name === row.common_name);

/** The risk models behind the rows, each once. */
export const modelsBehind = (rows: FuzzyRiskForecastRow[], models: ThreatModel[]): ThreatModel[] => {
    const used = new Map<string, ThreatModel>();
    rows.forEach((row) => {
        const model = modelBehind(row, models);
        if (model) used.set(model.id, model);
    });
    return Array.from(used.values());
};
