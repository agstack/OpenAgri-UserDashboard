import { useEffect, useMemo } from "react";
import { Stack, Typography } from "@mui/material";
import HealthAndSafetyIcon from '@mui/icons-material/HealthAndSafety';
import dayjs from "dayjs";
import useFetch from "@hooks/useFetch";
import { FuzzyRiskForecastResponse } from "@models/FuzzyRiskForecast";
import LoadError from "@components/shared/LoadError/LoadError";
import StatusChip, { StatusLevel } from "@components/shared/StatusChip/StatusChip";
import TodayCard from "./TodayCard";

const DAYS_AHEAD = 7;
const RANK: Record<string, number> = { High: 3, Moderate: 2, Low: 1 };
const LEVEL: Record<string, StatusLevel> = { High: 'bad', Moderate: 'caution', Low: 'good' };

interface ThreatSummary {
    name: string;
    worst: string;
    from: string;
}

/** The worst disease and pest risk per threat over the coming week, most serious first. */
const RiskCard = ({ parcelId }: { parcelId: string }) => {
    const { fetchData, loading, response, error } = useFetch<FuzzyRiskForecastResponse>(
        'proxy/pdm/api/v1/fuzzy-risk/fc/forecast/?format=json',
        { method: 'POST' },
    );

    const load = () => fetchData({ body: { parcel_id: parcelId, days_ahead: DAYS_AHEAD } });

    useEffect(() => { load(); }, [parcelId]);

    const threats = useMemo<ThreatSummary[]>(() => {
        const byThreat = new Map<string, ThreatSummary>();
        const rows = (Array.isArray(response) ? response : [])
            .filter((row) => RANK[row.risk_class] !== undefined)   // skip "Out of season"
            .sort((a, b) => a.date.localeCompare(b.date));
        for (const row of rows) {
            const name = row.common_name || row.scientific_name;
            const known = byThreat.get(name);
            if (!known || RANK[row.risk_class] > RANK[known.worst]) {
                byThreat.set(name, { name, worst: row.risk_class, from: row.date });
            }
        }
        return [...byThreat.values()].sort((a, b) => RANK[b.worst] - RANK[a.worst] || a.from.localeCompare(b.from));
    }, [response]);

    const fromWord = (date: string) => {
        const day = dayjs(date);
        if (day.isSame(dayjs(), 'day')) return 'today';
        if (day.isSame(dayjs().add(1, 'day'), 'day')) return 'tomorrow';
        return day.format('dddd');
    };

    const elevated = threats.filter((t) => t.worst !== 'Low');

    return (
        <TodayCard icon={<HealthAndSafetyIcon />} title="Disease and pest risk" to="/risk-forecast" linkLabel="Forecast" loading={loading}>
            {error && <LoadError what="the risk forecast" error={error} onRetry={load} />}
            {!error && response && threats.length === 0 && (
                <Typography color="text.secondary">No risk models are in season for this parcel this week.</Typography>
            )}
            {!error && threats.length > 0 && elevated.length === 0 && (
                <Stack spacing={1.5} alignItems="flex-start">
                    <StatusChip level="good" label="Low risk this week" />
                    <Typography variant="body2" color="text.secondary">
                        {threats.length === 1 ? '1 threat checked' : `${threats.length} threats checked`} for the next {DAYS_AHEAD} days.
                    </Typography>
                </Stack>
            )}
            {!error && elevated.length > 0 && (
                <Stack spacing={1.25}>
                    {elevated.slice(0, 3).map((threat) => (
                        <Stack key={threat.name} direction="row" alignItems="center" justifyContent="space-between" spacing={1} flexWrap="wrap" useFlexGap>
                            <div>
                                <Typography sx={{ fontWeight: 600 }}>{threat.name}</Typography>
                                <Typography variant="body2" color="text.secondary">From {fromWord(threat.from)}</Typography>
                            </div>
                            <StatusChip level={LEVEL[threat.worst]} label={`${threat.worst} risk`} />
                        </Stack>
                    ))}
                    {elevated.length > 3 && (
                        <Typography variant="body2" color="text.secondary">+{elevated.length - 3} more in the risk forecast.</Typography>
                    )}
                </Stack>
            )}
        </TodayCard>
    );
};

export default RiskCard;
