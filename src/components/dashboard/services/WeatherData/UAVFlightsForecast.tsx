import { useEffect, useMemo, useState } from "react";
import { Box, Card, CardContent, Skeleton, Stack, Typography } from "@mui/material";
import dayjs, { Dayjs } from "dayjs";
import ContentGuard from "@components/shared/ContentGuard/ContentGuard";
import LoadError from "@components/shared/LoadError/LoadError";
import StatusChip, { StatusLevel } from "@components/shared/StatusChip/StatusChip";
import { useSession } from "@contexts/SessionContext";
import useFetch from "@hooks/useFetch";
import { AgriculturalMachine } from "@models/AgriculturalMachine";
import { UAVFlightForecastModel, UAVStatus } from "@models/UAVFlightForecast";
import { DRONE_TYPE, UNSPECIFIED_TYPE } from "@utils/machineTypes";
import { forecastLocalTime, windMsToKmh } from "@utils/weatherFormat";
import { byDay, goodWindows } from "@utils/forecastSlots";

interface FlightStep {
    time: Dayjs;
    /** Status per drone model. */
    status: Record<string, UAVStatus>;
    weather?: UAVFlightForecastModel['weather_params'];
}

const VERDICT: Record<UAVStatus, { level: StatusLevel; label: string }> = {
    'OK': { level: 'good', label: 'Good to fly' },
    'MARGINAL': { level: 'caution', label: 'Marginal' },
    'NOT OK': { level: 'bad', label: "Don't fly" },
};

/** Weather for one step in words; wind arrives in m/s and rain in mm per hour. */
const weatherLine = (w?: FlightStep['weather']) => {
    if (!w) return '';
    const parts = [
        Number.isFinite(Number(w.temp)) ? `${Math.round(Number(w.temp))}°C` : undefined,
        `wind ${windMsToKmh(w.wind)} km/h`,
        Number.isFinite(Number(w.precipitation)) ? `chance of rain ${Math.round(Number(w.precipitation) * 100)}%` : undefined,
        Number(w.rain) >= 0.05 ? `rain ${Number(w.rain).toFixed(1)} mm/h` : undefined,
    ].filter(Boolean);
    return parts.join(' · ');
};

const DayCard = ({ day, steps, models }: { day: string; steps: FlightStep[]; models: string[] }) => (
    <Card>
        <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <div>
                <Typography variant="h6" component="h2">{dayjs(day).format('dddd D MMMM')}</Typography>
                {models.map((model) => {
                    const windows = goodWindows(steps, (s) => s.status[model] === 'OK');
                    return (
                        <Typography key={model} color="text.secondary">
                            {models.length > 1 ? `${model}: ` : ''}
                            {(() => {
                                const text = windows.length
                                    ? `good to fly ${windows.map((w) => `${w.start.format('HH:mm')}–${w.end.format('HH:mm')}`).join(', ')}`
                                    : 'no good flying window this day';
                                return models.length > 1 ? text : text.charAt(0).toUpperCase() + text.slice(1);
                            })()}
                        </Typography>
                    );
                })}
            </div>
            <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
                {steps.map((step) => (
                    <Box key={step.time.valueOf()} sx={{ display: 'grid', gridTemplateColumns: { xs: '3.25rem minmax(0, 1fr)', sm: '4rem minmax(0, 1fr) auto' }, columnGap: 1.5, rowGap: 0.75, alignItems: 'center', py: 1 }}>
                        <Typography sx={{ fontVariantNumeric: 'tabular-nums' }}>{step.time.format('HH:mm')}</Typography>
                        <Typography variant="body2" color="text.secondary">{weatherLine(step.weather)}</Typography>
                        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ gridColumn: { xs: '2', sm: 'auto' } }}>
                            {models.filter((m) => step.status[m]).map((model) => (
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
const UAVFlightsForecast = () => {
    const { session } = useSession();
    const [farmModels, setFarmModels] = useState<string[]>([]);

    const { fetchData: fetchForecast, loading: forecastLoading, response: forecastResponse, error: forecastError } = useFetch<UAVFlightForecastModel[]>(
        // No uavmodels filter: the service rejects the whole request (404) if any named model is not a
        // drone it knows, and farms also register tractors etc. We keep the farm's own drones below.
        `proxy/weather_data/api/data/flight-forecast5/?lat=${session?.farm_parcel?.location.lat}&lon=${session?.farm_parcel?.location.long}`,
        { method: 'GET' }
    );
    const { fetchData: fetchMachines, loading: machinesLoading, response: machinesResponse, error: machinesError } = useFetch<AgriculturalMachine[]>(
        'proxy/farmcalendar/api/v1/AgriculturalMachines/?format=json',
        { method: 'GET' }
    );

    useEffect(() => {
        if (session?.farm_parcel) fetchMachines();
    }, [session?.farm_parcel]);

    useEffect(() => {
        if (Array.isArray(machinesResponse)) {
            // Machines marked as something other than a drone are left out. Those without a type
            // (saved before Farm Calendar had types) still count, so existing drones keep their forecast.
            const drones = machinesResponse.filter((m) => !m.machine_type || m.machine_type === DRONE_TYPE || m.machine_type === UNSPECIFIED_TYPE);
            setFarmModels([...new Set(drones.map((m) => m.model).filter(Boolean))].sort((a, b) => a.localeCompare(b)));
        }
    }, [machinesResponse]);

    useEffect(() => {
        if (farmModels.length) fetchForecast();
    }, [farmModels]);

    const { days, models } = useMemo(() => {
        const own = new Set(farmModels);
        const steps = new Map<string, FlightStep>();
        for (const item of Array.isArray(forecastResponse) ? forecastResponse : []) {
            if (!own.has(item.uav_model)) continue;
            const step = steps.get(item.timestamp) ?? { time: forecastLocalTime(item.timestamp), status: {}, weather: item.weather_params };
            step.status[item.uav_model] = item.status;
            steps.set(item.timestamp, step);
        }
        const sorted = [...steps.values()].sort((a, b) => a.time.valueOf() - b.time.valueOf());
        const seen = new Set<string>();
        sorted.forEach((s) => Object.keys(s.status).forEach((m) => seen.add(m)));
        return { days: byDay(sorted), models: [...seen].sort((a, b) => a.localeCompare(b)) };
    }, [forecastResponse, farmModels]);

    const loading = machinesLoading || forecastLoading;
    const error = machinesError ?? forecastError;
    const noMachines = Array.isArray(machinesResponse) && machinesResponse.length === 0;
    // There are machines, but all are marked as something other than a drone.
    const noDrones = Array.isArray(machinesResponse) && machinesResponse.length > 0 && farmModels.length === 0;

    return (
        <ContentGuard condition={session?.farm_parcel}>
            {loading && <Skeleton variant="rectangular" height={240} />}
            {!loading && error && (
                <LoadError what={machinesError ? 'the machinery list' : 'the drone flight forecast'} error={error} onRetry={() => fetchMachines()} />
            )}
            {!loading && !error && noMachines && (
                <Typography color="text.secondary">No machines are registered, so there are no drone flight forecasts. Add your drone under My farm › Machinery.</Typography>
            )}
            {!loading && !error && noDrones && (
                <Typography color="text.secondary">None of your machines is marked as a drone. To see flight forecasts, set your drone's type to Drone under My farm › Machinery.</Typography>
            )}
            {!loading && !error && forecastResponse && models.length === 0 && !noMachines && !noDrones && (
                <Typography color="text.secondary">None of the registered machines is a drone model the forecast knows, so there is nothing to show.</Typography>
            )}
            {!loading && !error && models.length > 0 && (
                <Stack spacing={2}>
                    {days.map(([day, steps]) => <DayCard key={day} day={day} steps={steps} models={models} />)}
                </Stack>
            )}
        </ContentGuard>
    );
};

export default UAVFlightsForecast;
