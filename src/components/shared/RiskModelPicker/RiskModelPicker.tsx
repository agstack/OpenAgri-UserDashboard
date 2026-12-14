import { useMemo } from 'react';
import { Autocomplete, createFilterOptions, TextField } from '@mui/material';
import { ThreatModel } from '@models/ThreatModel';
import { RiskModelOption, riskModelOptions } from '@utils/riskModelOptions';

interface RiskModelPickerProps {
    models: ThreatModel[];
    cropNameById: Map<string, string>;
    selectedIds: string[];
    onChange: (ids: string[]) => void;
    label?: string;
}

const filter = createFilterOptions<RiskModelOption>({ stringify: (o) => o.searchText });

/** Choose risk models: alphabetical, each with its crop, searchable by name, scientific name or crop. */
const RiskModelPicker: React.FC<RiskModelPickerProps> = ({
    models,
    cropNameById,
    selectedIds,
    onChange,
    label = 'Risks to include (leave empty for all)',
}) => {
    const options = useMemo(() => riskModelOptions(models, cropNameById), [models, cropNameById]);
    const selected = useMemo(() => options.filter((o) => selectedIds.includes(o.id)), [options, selectedIds]);
    return (
        <Autocomplete<RiskModelOption, true>
            multiple
            disableCloseOnSelect
            options={options}
            value={selected}
            onChange={(_, value) => onChange(value.map((o) => o.id))}
            getOptionLabel={(o) => o.label}
            isOptionEqualToValue={(a, b) => a.id === b.id}
            filterOptions={filter}
            renderInput={(params) => <TextField {...params} label={label} placeholder="Search by name or crop" />}
        />
    );
};

export default RiskModelPicker;
