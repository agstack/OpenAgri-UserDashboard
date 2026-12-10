import { useEffect, useMemo } from 'react';
import { Stack, Typography } from '@mui/material';
import SanitizerIcon from '@mui/icons-material/Sanitizer';
import dayjs from 'dayjs';
import useFetch from '@hooks/useFetch';
import { SprayForecastModel, SprayStatus } from '@models/SprayForecast';
import { forecastLocalTime } from '@utils/weatherFormat';
import { dayWord, goodWindows } from '@utils/forecastSlots';
import LoadError from '@components/shared/LoadError/LoadError';
import StatusChip, { StatusLevel } from '@components/shared/StatusChip/StatusChip';
import TodayCard from './TodayCard';

/** Forecast slots are three hours long. */
const SLOT_HOURS = 3;

const VERDICT: Record<SprayStatus, { level: StatusLevel; label: string }> = {
    optimal: { level: 'good', label: 'Good for spraying' },
    marginal: { level: 'caution', label: 'Marginal for spraying' },
    unsuitable: { level: 'bad', label: 'Not suitable for spraying' },
};

/** Spraying conditions now, and the next good window in the coming three days. */
const SprayCard = ({ lat, lon }: { lat: number; lon: number }) => {
    const { fetchData, loading, response, error } = useFetch<SprayForecastModel[]>(
        `proxy/weather_data/api/data/spray-forecast/?lat=${lat}&lon=${lon}`,
        { method: 'GET' },
    );

    useEffect(() => {
        fetchData();
    }, [lat, lon]);

    const { current, nextWindow } = useMemo(() => {
        const steps = (Array.isArray(response) ? response : [])
            .map((item) => ({ time: forecastLocalTime(item.timestamp), status: item.spray_conditions }))
            .sort((a, b) => a.time.valueOf() - b.time.valueOf());
        const now = dayjs();
        const horizon = now.add(3, 'day');
        const currentStep =
            steps.find((s) => !now.isBefore(s.time) && now.isBefore(s.time.add(SLOT_HOURS, 'hour'))) ??
            steps.find((s) => s.time.isAfter(now));
        // First good window that has not ended yet, within three days; it starts no earlier than now.
        const window = goodWindows(steps, (s) => s.status === 'optimal', SLOT_HOURS).find(
            (w) => w.end.isAfter(now) && !w.start.isAfter(horizon),
        );
        return {
            current: currentStep,
            nextWindow: window && { start: window.start.isBefore(now) ? now : window.start, end: window.end },
        };
    }, [response]);

    return (
        <TodayCard
            icon={<SanitizerIcon />}
            title="Spraying"
            to="/weather-data"
            linkLabel="Spray window"
            loading={loading}
        >
            {error && <LoadError what="the spray forecast" error={error} onRetry={() => fetchData()} />}
            {!error && response && !current && (
                <Typography color="text.secondary">
                    No spray forecast is available for this parcel right now.
                </Typography>
            )}
            {!error && current && (
                <Stack spacing={1.5} alignItems="flex-start">
                    <StatusChip
                        level={VERDICT[current.status]?.level ?? 'info'}
                        label={`${VERDICT[current.status]?.label ?? current.status} now`}
                    />
                    <Typography>
                        {nextWindow
                            ? `Next good window: ${dayWord(nextWindow.start)} ${nextWindow.start.format('HH:mm')}–${nextWindow.end.format('HH:mm')}${nextWindow.end.isSame(nextWindow.start, 'day') ? '' : ` (${dayWord(nextWindow.end)})`}.`
                            : 'No good spraying window in the next three days.'}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        Based on forecast wind, rain, temperature and humidity in three-hour steps.
                    </Typography>
                </Stack>
            )}
        </TodayCard>
    );
};

export default SprayCard;
