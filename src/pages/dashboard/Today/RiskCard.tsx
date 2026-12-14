import { useEffect, useMemo, useState } from 'react';
import { Link, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import HealthAndSafetyIcon from '@mui/icons-material/HealthAndSafety';
import dayjs from 'dayjs';
import useFetch from '@hooks/useFetch';
import { FuzzyRiskForecastResponse } from '@models/FuzzyRiskForecast';
import LoadError from '@components/shared/LoadError/LoadError';
import StatusChip from '@components/shared/StatusChip/StatusChip';
import { isElevated, RISK_RANK as RANK, RISK_STATUS as LEVEL } from '@utils/riskClasses';
import TodayCard from './TodayCard';
import RiskModelSources from '@components/shared/ModelSource/RiskModelSources';
import useParcelRiskModels, { cropList } from '@hooks/useParcelRiskModels';

const DAYS_AHEAD = 7;

interface ThreatSummary {
    name: string;
    worst: string;
    from: string;
}

/**
 * The worst disease and pest risk per threat over the coming week, most serious first, for the
 * parcel's own crops only (without them the service would check every crop's models).
 */
const RiskCard = ({ parcelId }: { parcelId: string }) => {
    const risk = useParcelRiskModels(parcelId);
    const {
        fetchData,
        loading: forecastLoading,
        response,
        error: forecastError,
    } = useFetch<FuzzyRiskForecastResponse>('proxy/pdm/api/v1/fuzzy-risk/fc/forecast/?format=json', { method: 'POST' });
    const modelIds = risk.models.map((m) => m.id);
    const modelKey = modelIds.join(',');
    // Which parcel and models the shown forecast was made for: after switching to a parcel without
    // models, the previous parcel's forecast must not stay on the card.
    const [forecastFor, setForecastFor] = useState<string>();
    const currentKey = `${parcelId}|${modelKey}`;

    const load = () => {
        if (modelIds.length) {
            setForecastFor(currentKey);
            fetchData({ body: { parcel_id: parcelId, days_ahead: DAYS_AHEAD, threat_model_ids: modelIds } });
        }
    };

    useEffect(() => {
        if (risk.ready) load();
    }, [risk.ready, parcelId, modelKey]);

    const loading = risk.loading || forecastLoading;
    const error = risk.error || forecastError;
    const crops = cropList(risk.cropNames);
    const noCrop = risk.ready && risk.cropNames.length === 0;
    const noModels = risk.ready && risk.cropNames.length > 0 && modelIds.length === 0;

    const threats = useMemo<ThreatSummary[]>(() => {
        const byThreat = new Map<string, ThreatSummary>();
        const rows = (Array.isArray(response) && forecastFor === currentKey && risk.ready ? response : [])
            .filter((row) => RANK[row.risk_class] !== undefined) // skip "Out of season"
            .sort((a, b) => a.date.localeCompare(b.date));
        for (const row of rows) {
            const name = row.common_name || row.scientific_name;
            const known = byThreat.get(name);
            if (!known || RANK[row.risk_class] > RANK[known.worst]) {
                byThreat.set(name, { name, worst: row.risk_class, from: row.date });
            }
        }
        return [...byThreat.values()].sort((a, b) => RANK[b.worst] - RANK[a.worst] || a.from.localeCompare(b.from));
    }, [response, forecastFor, currentKey, risk.ready]);

    const fromWord = (date: string) => {
        const day = dayjs(date);
        if (day.isSame(dayjs(), 'day')) return 'today';
        if (day.isSame(dayjs().add(1, 'day'), 'day')) return 'tomorrow';
        return day.format('dddd');
    };

    const elevated = threats.filter((t) => isElevated(t.worst));

    return (
        <TodayCard
            icon={<HealthAndSafetyIcon />}
            title="Disease and pest risk"
            to="/risk-forecast"
            linkLabel="Forecast"
            loading={loading}
        >
            {error && <LoadError what="the risk forecast" error={error} onRetry={risk.error ? risk.reload : load} />}
            {!error && noCrop && (
                <Stack spacing={1} alignItems="flex-start">
                    <Typography color="text.secondary">
                        No crop is recorded for this parcel, so there are no disease or pest risks to check.
                    </Typography>
                    <Link component={RouterLink} to="/farm-crops" variant="body2">
                        Add the parcel's crop
                    </Link>
                </Stack>
            )}
            {!error && noModels && (
                <Typography color="text.secondary">OpenAgri has no disease or pest models for {crops} yet.</Typography>
            )}
            {!error && !noCrop && !noModels && response && forecastFor === currentKey && threats.length === 0 && (
                <Typography color="text.secondary">No disease or pest of {crops} is in season this week.</Typography>
            )}
            {!error && threats.length > 0 && elevated.length === 0 && (
                <Stack spacing={1.5} alignItems="flex-start">
                    <StatusChip level="good" label="Low risk this week" />
                    <Typography variant="body2" color="text.secondary">
                        {threats.length === 1 ? '1 threat' : `${threats.length} threats`} to {crops} checked for the
                        next {DAYS_AHEAD} days.
                    </Typography>
                </Stack>
            )}
            {!error && elevated.length > 0 && (
                <Stack spacing={1.25}>
                    {elevated.slice(0, 3).map((threat) => (
                        <Stack
                            key={threat.name}
                            direction="row"
                            alignItems="center"
                            justifyContent="space-between"
                            spacing={1}
                            flexWrap="wrap"
                            useFlexGap
                        >
                            <div>
                                <Typography sx={{ fontWeight: 600 }}>{threat.name}</Typography>
                                <Typography variant="body2" color="text.secondary">
                                    From {fromWord(threat.from)}
                                </Typography>
                            </div>
                            <StatusChip level={LEVEL[threat.worst]} label={`${threat.worst} risk`} />
                        </Stack>
                    ))}
                    {elevated.length > 3 && (
                        <Typography variant="body2" color="text.secondary">
                            +{elevated.length - 3} more in the risk forecast.
                        </Typography>
                    )}
                </Stack>
            )}
            {!error && threats.length > 0 && Array.isArray(response) && (
                <RiskModelSources rows={response} models={risk.models} compact />
            )}
        </TodayCard>
    );
};

export default RiskCard;
