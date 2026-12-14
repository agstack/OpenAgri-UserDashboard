import { Stack, Typography } from '@mui/material';
import { FuzzyRiskForecastRow } from '@models/FuzzyRiskForecast';
import { ThreatModel } from '@models/ThreatModel';
import ModelSourceLine from './ModelSourceLine';
import { modelsBehind } from '@utils/modelsBehind';

interface RiskModelSourcesProps {
    rows: FuzzyRiskForecastRow[];
    models: ThreatModel[];
    /** One line, for a small card. */
    compact?: boolean;
}

/** Who made the risk models behind a forecast, and that none of them is field-validated (when that is so). */
const RiskModelSources: React.FC<RiskModelSourcesProps> = ({ rows, models, compact = false }) => {
    const used = modelsBehind(rows, models);
    if (used.length === 0) return null;
    const groups = new Map<string, { model: ThreatModel; count: number }>();
    used.forEach((m) => {
        const key = [m.author ?? '', m.version ?? '', m.validation_status ?? 'unknown'].join('|');
        const group = groups.get(key);
        if (group) group.count += 1;
        else groups.set(key, { model: m, count: 1 });
    });
    const sources = Array.from(groups.values()).sort((a, b) => b.count - a.count);
    const noneFieldChecked = used.every((m) => m.validation_status !== 'field_validated');

    if (compact) {
        const known = sources.filter((s) => s.model.author);
        if (known.length === 0) return null;
        return (
            <ModelSourceLine
                source={known[0].model}
                prefix={known.length > 1 ? 'Risk models (mostly)' : 'Risk models'}
            />
        );
    }
    return (
        <Stack spacing={0.25}>
            <Typography variant="subtitle2" component="h3">
                About these risk models
            </Typography>
            {sources.map(({ model, count }) => (
                <ModelSourceLine
                    key={[model.author, model.version, model.validation_status].join('|')}
                    source={model}
                    prefix={count === 1 ? '1 risk model' : `${count} risk models`}
                    showMissing
                />
            ))}
            {noneFieldChecked && (
                <Typography variant="caption" color="text.secondary" component="p">
                    None of these models is field-validated: use the risks as an indication, together with field
                    monitoring.
                </Typography>
            )}
        </Stack>
    );
};

export default RiskModelSources;
