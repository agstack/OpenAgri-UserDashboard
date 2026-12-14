import { ThreatModel } from '@models/ThreatModel';

export interface RiskModelOption {
    id: string;
    /** E.g. "Brown rot (Cherry)": the same pest or disease exists for several crops. */
    label: string;
    /** What a search matches: the label and the scientific name. */
    searchText: string;
}

/** The risk models as choices: named with their crop, in alphabetical order (name, then crop). */
export const riskModelOptions = (models: ThreatModel[], cropNameById: Map<string, string>): RiskModelOption[] =>
    models
        .map((m) => {
            const name = m.common_name || m.scientific_name;
            const crop = cropNameById.get(m.crop_id);
            const label = crop ? `${name} (${crop})` : name;
            return { id: m.id, label, searchText: `${label} ${m.scientific_name}` };
        })
        .sort((a, b) => a.label.localeCompare(b.label, 'en', { sensitivity: 'base' }));
