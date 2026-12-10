import { useEffect, useMemo } from 'react';
import { Box, Card, CardContent, Skeleton, Stack, Typography } from '@mui/material';
import dayjs, { Dayjs } from 'dayjs';
import ContentGuard from '@components/shared/ContentGuard/ContentGuard';
import LoadError from '@components/shared/LoadError/LoadError';
import StatusChip, { StatusLevel } from '@components/shared/StatusChip/StatusChip';
import { useSession } from '@contexts/SessionContext';
import useFetch from '@hooks/useFetch';
import { SprayForecastModel, SprayStatus } from '@models/SprayForecast';
import { forecastLocalTime } from '@utils/weatherFormat';
import { byDay, goodWindows, windowText } from '@utils/forecastSlots';

interface SprayStep {
    time: Dayjs;
    status: SprayStatus;
    details?: SprayForecastModel['detailed_status'];
}

const VERDICT: Record<SprayStatus, { level: StatusLevel; label: string }> = {
    optimal: { level: 'good', label: 'Good' },
    marginal: { level: 'caution', label: 'Marginal' },
    unsuitable: { level: 'bad', label: 'Not suitable' },
};

// The checks the weather service makes, in plain words.
const FACTORS: { key: keyof SprayForecastModel['detailed_status']; label: string }[] = [
    { key: 'wind_status', label: 'wind' },
    { key: 'precipitation_status', label: 'rain' },
    { key: 'temperature_status', label: 'temperature' },
    { key: 'humidity_status', label: 'humidity' },
    { key: 'delta_t_status', label: 'Delta-T' },
];

/** "Held back by wind (marginal), rain (not suitable)", or that all checks pass. */
const reasons = (step: SprayStep): string => {
    if (!step.details) return '';
    const limits = FACTORS.filter((f) => step.details![f.key] && step.details![f.key] !== 'optimal').map(
        (f) => `${f.label} (${step.details![f.key] === 'unsuitable' ? 'not suitable' : 'marginal'})`,
    );
    return limits.length
        ? `Held back by ${limits.join(', ')}`
        : 'Wind, rain, temperature, humidity and Delta-T all in range';
};

const DayCard = ({ day, steps }: { day: string; steps: SprayStep[] }) => {
    const windows = goodWindows(steps, (s) => s.status === 'optimal');
    return (
        <Card>
            <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                <div>
                    <Typography variant="h6" component="h2">
                        {dayjs(day).format('dddd D MMMM')}
                    </Typography>
                    <Typography color="text.secondary">
                        {windows.length
                            ? `Good for spraying ${windows.map(windowText).join(', ')}`
                            : 'No good spraying window this day'}
                    </Typography>
                </div>
                <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
                    {steps.map((step) => (
                        <Box
                            key={step.time.valueOf()}
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: { xs: '3.25rem auto', sm: '4rem 9.5rem minmax(0, 1fr)' },
                                columnGap: 1.5,
                                rowGap: 0.5,
                                alignItems: 'center',
                                py: 1,
                            }}
                        >
                            <Typography sx={{ fontVariantNumeric: 'tabular-nums' }}>
                                {step.time.format('HH:mm')}
                            </Typography>
                            <Box>
                                <StatusChip
                                    size="small"
                                    level={VERDICT[step.status]?.level ?? 'info'}
                                    label={VERDICT[step.status]?.label ?? step.status}
                                />
                            </Box>
                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ gridColumn: { xs: '2', sm: 'auto' } }}
                            >
                                {reasons(step)}
                            </Typography>
                        </Box>
                    ))}
                </Stack>
            </CardContent>
        </Card>
    );
};

/** Spraying conditions per three-hour step, with good windows per day and the reason when not. */
const SprayForecast = () => {
    const { session } = useSession();
    const lat = session?.farm_parcel?.location.lat;
    const lon = session?.farm_parcel?.location.long;

    const { fetchData, loading, response, error } = useFetch<SprayForecastModel[]>(
        `proxy/weather_data/api/data/spray-forecast/?lat=${lat}&lon=${lon}`,
        { method: 'GET' },
    );

    useEffect(() => {
        if (session?.farm_parcel) fetchData();
    }, [session?.farm_parcel]);

    const days = useMemo(() => {
        const steps: SprayStep[] = (Array.isArray(response) ? response : [])
            .map((item) => ({
                time: forecastLocalTime(item.timestamp),
                status: item.spray_conditions,
                details: item.detailed_status,
            }))
            .sort((a, b) => a.time.valueOf() - b.time.valueOf());
        return byDay(steps);
    }, [response]);

    return (
        <ContentGuard condition={session?.farm_parcel}>
            {loading && <Skeleton variant="rectangular" height={240} />}
            {!loading && error && <LoadError what="the spray forecast" error={error} onRetry={() => fetchData()} />}
            {!loading && !error && response && days.length === 0 && (
                <Typography color="text.secondary">
                    No spray forecast is available for this parcel right now.
                </Typography>
            )}
            {!loading && !error && (
                <Stack spacing={2}>
                    {days.map(([day, steps]) => (
                        <DayCard key={day} day={day} steps={steps} />
                    ))}
                    {days.length > 0 && (
                        <Typography variant="body2" color="text.secondary">
                            Delta-T is the difference between the air temperature and the wet-bulb temperature; it shows
                            how quickly spray droplets evaporate.
                        </Typography>
                    )}
                </Stack>
            )}
        </ContentGuard>
    );
};

export default SprayForecast;
