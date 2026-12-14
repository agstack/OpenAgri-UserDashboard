import { FuzzyRiskForecastRow } from '@models/FuzzyRiskForecast';
import { ThreatModel } from '@models/ThreatModel';

/** The risk models behind the rows, matched by model_uuid or, for older services, by name. */
export const modelsBehind = (rows: FuzzyRiskForecastRow[], models: ThreatModel[]): ThreatModel[] => {
    const byUuid = new Map(models.filter((m) => m.model_uuid).map((m) => [m.model_uuid as string, m]));
    const used = new Map<string, ThreatModel>();
    rows.forEach((row) => {
        const model =
            (row.model_uuid ? byUuid.get(row.model_uuid) : undefined) ??
            models.find((m) => m.scientific_name === row.scientific_name && m.common_name === row.common_name);
        if (model) used.set(model.id, model);
    });
    return Array.from(used.values());
};
