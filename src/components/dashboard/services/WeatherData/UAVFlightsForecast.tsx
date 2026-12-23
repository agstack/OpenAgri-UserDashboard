import { useEffect, useMemo } from 'react';
import { Box, Card, CardContent, Skeleton, Stack, Typography } from '@mui/material';
import dayjs, { Dayjs } from 'dayjs';
import ContentGuard from '@components/shared/ContentGuard/ContentGuard';
import LoadError from '@components/shared/LoadError/LoadError';
import StatusChip, { StatusLevel } from '@components/shared/StatusChip/StatusChip';
import { useSession } from '@contexts/SessionContext';
import useFetch from '@hooks/useFetch';
import { UAVFlightForecastModel, UAVStatus } from '@models/UAVFlightForecast';
import { forecastLocalTime, windMsToKmh } from '@utils/weatherFormat';
import { byDay, goodWindows, windowText } from '@utils/forecastSlots';

interface FlightStep {
    time: Dayjs;
    /** Status per drone model. */
    status: Record<string, UAVStatus>;
    weather?: UAVFlightForecastModel['weather_params'];
}

const VERDICT: Record<UAVStatus, { level: StatusLevel; label: string }> = {
    OK: { level: 'good', label: 'Good to fly' },
    MARGINAL: { level: 'caution', label: 'Marginal' },
    'NOT OK': { level: 'bad', label: "Don't fly" },
};

/** Weather for one step in words; wind arrives in m/s and rain in mm per hour. */
const weatherLine = (w?: FlightStep['weather']) => {
    if (!w) return '';
    const parts = [
        Number.isFinite(Number(w.temp)) ? `${Math.round(Number(w.temp))}°C` : undefined,
        `wind ${windMsToKmh(w.wind)} km/h`,
        Number.isFinite(Number(w.precipitation))
            ? `chance of rain ${Math.round(Number(w.precipitation) * 100)}%`
            : undefined,
        Number(w.rain) >= 0.05 ? `rain ${Number(w.rain).toFixed(1)} mm/h` : undefined,
    ].filter(Boolean);
    return parts.join(' · ');
};

const DayCard = ({ day, steps, models }: { day: string; steps: FlightStep[]; models: string[] }) => (
    <Card>
        <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <div>
                <Typography variant="h6" component="h2">
                    {dayjs(day).format('dddd D MMMM')}
                </Typography>
                {models.map((model) => {
                    const windows = goodWindows(steps, (s) => s.status[model] === 'OK');
                    return (
                        <Typography key={model} color="text.secondary">
                            {models.length > 1 ? `${model}: ` : ''}
                            {(() => {
                                const text = windows.length
                                    ? `good to fly ${windows.map(windowText).join(', ')}`
                                    : 'no good flying window this day';
                                return models.length > 1 ? text : text.charAt(0).toUpperCase() + text.slice(1);
                            })()}
                        </Typography>
                    );
                })}
            </div>
            <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
                {steps.map((step) => (
                    <Box
                        key={step.time.valueOf()}
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '3.25rem minmax(0, 1fr)', sm: '4rem minmax(0, 1fr) auto' },
                            columnGap: 1.5,
                            rowGap: 0.75,
                            alignItems: 'center',
                            py: 1,
                        }}
                    >
                        <Typography sx={{ fontVariantNumeric: 'tabular-nums' }}>{step.time.format('HH:mm')}</Typography>
                        <Typography variant="body2" color="text.secondary">
                            {weatherLine(step.weather)}
                        </Typography>
                        <Stack
                            direction="row"
                            spacing={1}
                            useFlexGap
                            flexWrap="wrap"
                            sx={{ gridColumn: { xs: '2', sm: 'auto' } }}
                        >
                            {models
                                .filter((m) => step.status[m])
                                .map((model) => (
                                    <StatusChip
                                        key={model}
                                        size="small"
                                        level={VERDICT[step.status[model]]?.level ?? 'info'}
                                        label={`${models.length > 1 ? `${model}: ` : ''}${VERDICT[step.status[model]]?.label ?? step.status[model]}`}
                                    />
                                ))}
                        </Stack>
                    </Box>
                ))}
            </Stack>
        </CardContent>
    </Card>
);

/** Flying conditions for the farm's own drones, per three-hour step. */
/** The ID part of a Farm Calendar URN (after the last colon). */
const idOf = (urn?: string) => urn?.split(':').pop() ?? '';

const UAVFlightsForecast = () => {
    const { session } = useSession();

    const {
        fetchData: fetchForecast,
        loading: forecastLoading,
        response: forecastResponse,
        error: forecastError,
    } = useFetch<UAVFlightForecastModel[]>(
        // With parcel_id the Weather service answers for this parcel's own drones, as Farm Calendar lists them
        // (it reads the machines every five minutes), so the page needs no machine list of its own. An older
        // Weather service ignores the parameter and answers for every drone it knows.
        `proxy/weather_data/api/data/flight-forecast5/?lat=${session?.farm_parcel?.location.lat}&lon=${session?.farm_parcel?.location.long}&parcel_id=${idOf(session?.farm_parcel?.['@id'])}`,
        { method: 'GET' },
    );

    useEffect(() => {
        if (session?.farm_parcel) fetchForecast();
    }, [session?.farm_parcel]);

    const { days, models } = useMemo(() => {
        const steps = new Map<string, FlightStep>();
        for (const item of Array.isArray(forecastResponse) ? forecastResponse : []) {
            const step = steps.get(item.timestamp) ?? {
                time: forecastLocalTime(item.timestamp),
                status: {},
                weather: item.weather_params,
            };
            step.status[item.uav_model] = item.status;
            steps.set(item.timestamp, step);
        }
        const sorted = [...steps.values()].sort((a, b) => a.time.valueOf() - b.time.valueOf());
        const seen = new Set<string>();
        sorted.forEach((s) => Object.keys(s.status).forEach((m) => seen.add(m)));
        return { days: byDay(sorted), models: [...seen].sort((a, b) => a.localeCompare(b)) };
    }, [forecastResponse]);

    const loading = forecastLoading;
    const error = forecastError;
    // The Weather service knows no drone on this parcel: none registered, none with this parcel, or none of a model it knows.
    const noDrones = Array.isArray(forecastResponse) && forecastResponse.length === 0;

    return (
        <ContentGuard condition={session?.farm_parcel}>
            {loading && <Skeleton variant="rectangular" height={240} />}
            {!loading && error && (
                <LoadError what="the drone flight forecast" error={error} onRetry={() => fetchForecast()} />
            )}
            {!loading && !error && noDrones && (
                <Typography color="text.secondary">
                    There is no drone flight forecast for this parcel. To see one, add the drone under My farm ›
                    Machinery with this parcel and the type Drone, with a model the Weather service knows.
                </Typography>
            )}
            {!loading && !error && models.length > 0 && (
                <Stack spacing={2}>
                    {days.map(([day, steps]) => (
                        <DayCard key={day} day={day} steps={steps} models={models} />
                    ))}
                </Stack>
            )}
        </ContentGuard>
    );
};

export default UAVFlightsForecast;
