import { useEffect, useMemo } from 'react';
import { Box, Card, CardContent, Skeleton, Stack, Typography } from '@mui/material';
import WaterDropIcon from '@mui/icons-material/WaterDrop';
import NavigationIcon from '@mui/icons-material/Navigation';
import dayjs from 'dayjs';
import ContentGuard from '@components/shared/ContentGuard/ContentGuard';
import LoadError from '@components/shared/LoadError/LoadError';
import { useSession } from '@contexts/SessionContext';
import useFetch from '@hooks/useFetch';
import { WeatherForecastModel } from '@models/WeatherForecast';
import { windMsToKmh } from '@utils/weatherFormat';
import { byDay, compassPoint, ForecastSlot, forecastSlots } from '@utils/forecastSlots';

// Time, temperature, rain, wind on phones; humidity added from tablet width up.
const COLUMNS = {
    xs: '3.25rem 2.75rem minmax(0, 1fr) minmax(0, 1.2fr)',
    sm: '4rem 4rem minmax(0, 1fr) minmax(0, 1fr) 5.5rem',
};

const percent = (value?: number) => (value === undefined ? '–' : `${Math.round(value * 100)}%`);

const DaySummary = ({ slots }: { slots: ForecastSlot[] }) => {
    const temps = slots.map((s) => s.temperature).filter((t): t is number => t !== undefined);
    const rainChance = Math.max(0, ...slots.map((s) => s.rainChance ?? 0));
    const rainMm = slots.reduce((sum, s) => sum + (s.rainMm ?? 0), 0);
    const wind = Math.max(0, ...slots.map((s) => s.windSpeed ?? 0));
    const parts = [
        temps.length ? `High ${Math.round(Math.max(...temps))}° · Low ${Math.round(Math.min(...temps))}°` : undefined,
        `Chance of rain up to ${percent(rainChance)}${rainMm >= 0.1 ? ` · ${rainMm.toFixed(1)} mm` : ''}`,
        `Wind up to ${windMsToKmh(wind)} km/h`,
    ].filter(Boolean);
    return <Typography color="text.secondary">{parts.join(' · ')}</Typography>;
};

const DayCard = ({ day, slots }: { day: string; slots: ForecastSlot[] }) => (
    <Card>
        <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <div>
                <Typography variant="h6" component="h2">
                    {dayjs(day).format('dddd D MMMM')}
                </Typography>
                <DaySummary slots={slots} />
            </div>
            <Box
                role="table"
                aria-label={`Forecast for ${dayjs(day).format('dddd D MMMM')}`}
                sx={{ fontVariantNumeric: 'tabular-nums' }}
            >
                <Box
                    role="row"
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: COLUMNS,
                        columnGap: 1.5,
                        pb: 0.75,
                        borderBottom: 1,
                        borderColor: 'divider',
                    }}
                >
                    {['Time', 'Temp', 'Rain', 'Wind'].map((label) => (
                        <Typography
                            key={label}
                            role="columnheader"
                            variant="body2"
                            color="text.secondary"
                            sx={{ fontWeight: 600 }}
                        >
                            {label}
                        </Typography>
                    ))}
                    <Typography
                        role="columnheader"
                        variant="body2"
                        color="text.secondary"
                        sx={{ fontWeight: 600, display: { xs: 'none', sm: 'block' } }}
                    >
                        Humidity
                    </Typography>
                </Box>
                {slots.map((slot) => {
                    const rainy = (slot.rainChance ?? 0) >= 0.5;
                    const from = compassPoint(slot.windDirection);
                    return (
                        <Box
                            key={slot.time.valueOf()}
                            role="row"
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: COLUMNS,
                                columnGap: 1.5,
                                alignItems: 'center',
                                py: 1,
                                borderBottom: 1,
                                borderColor: 'divider',
                                '&:last-of-type': { borderBottom: 0 },
                            }}
                        >
                            <Typography role="cell">{slot.time.format('HH:mm')}</Typography>
                            <Typography role="cell" sx={{ fontWeight: 600 }}>
                                {slot.temperature === undefined ? '–' : `${Math.round(slot.temperature)}°`}
                            </Typography>
                            <Typography
                                role="cell"
                                sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minWidth: 0 }}
                            >
                                <WaterDropIcon
                                    aria-hidden
                                    sx={{ fontSize: 18, color: rainy ? 'primary.main' : 'action.disabled' }}
                                />
                                <span>
                                    {percent(slot.rainChance)}
                                    {(slot.rainMm ?? 0) >= 0.1 ? ` · ${slot.rainMm!.toFixed(1)} mm` : ''}
                                </span>
                            </Typography>
                            <Typography
                                role="cell"
                                sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minWidth: 0 }}
                            >
                                {slot.windDirection !== undefined && (
                                    // The arrow points where the wind blows to; the text says where it comes from.
                                    <NavigationIcon
                                        aria-hidden
                                        sx={{
                                            fontSize: 16,
                                            transform: `rotate(${(slot.windDirection + 180) % 360}deg)`,
                                            color: 'text.secondary',
                                        }}
                                    />
                                )}
                                <span>
                                    {windMsToKmh(slot.windSpeed)} km/h{from ? ` from ${from}` : ''}
                                </span>
                            </Typography>
                            <Typography role="cell" sx={{ display: { xs: 'none', sm: 'block' } }}>
                                {slot.humidity === undefined ? '–' : `${Math.round(slot.humidity)}%`}
                            </Typography>
                        </Box>
                    );
                })}
            </Box>
        </CardContent>
    </Card>
);

/** Five-day forecast in three-hour steps, one card per day, readable on a phone. */
const WeatherForecast = () => {
    const { session } = useSession();
    const lat = session?.farm_parcel?.location.lat;
    const lon = session?.farm_parcel?.location.long;

    const { fetchData, loading, response, error } = useFetch<WeatherForecastModel[]>(
        `proxy/weather_data/api/data/forecast5/?lat=${lat}&lon=${lon}`,
        { method: 'GET' },
    );

    useEffect(() => {
        if (session?.farm_parcel) fetchData();
    }, [session?.farm_parcel]);

    const days = useMemo(() => byDay(forecastSlots(response)), [response]);

    return (
        <ContentGuard condition={session?.farm_parcel}>
            {loading && <Skeleton variant="rectangular" height={240} />}
            {!loading && error && <LoadError what="the weather forecast" error={error} onRetry={() => fetchData()} />}
            {!loading && !error && response && days.length === 0 && (
                <Typography color="text.secondary">No forecast is available for this parcel right now.</Typography>
            )}
            {!loading && !error && (
                <Stack spacing={2}>
                    {days.map(([day, slots]) => (
                        <DayCard key={day} day={day} slots={slots} />
                    ))}
                </Stack>
            )}
        </ContentGuard>
    );
};

export default WeatherForecast;
