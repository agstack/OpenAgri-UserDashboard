import { useEffect, useMemo } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import CloudIcon from '@mui/icons-material/Cloud';
import WaterDropOutlinedIcon from '@mui/icons-material/WaterDropOutlined';
import dayjs from 'dayjs';
import useFetch from '@hooks/useFetch';
import { WeatherForecastModel } from '@models/WeatherForecast';
import { windMsToKmh } from '@utils/weatherFormat';
import { byDay, compassPoint, ForecastSlot, forecastSlots } from '@utils/forecastSlots';
import LoadError from '@components/shared/LoadError/LoadError';
import TodayCard from './TodayCard';

/** Current conditions and the next three days for the selected parcel. */
const WeatherCard = ({ lat, lon }: { lat: number; lon: number }) => {
    const { fetchData, loading, response, error } = useFetch<WeatherForecastModel[]>(
        `proxy/weather_data/api/data/forecast5/?lat=${lat}&lon=${lon}`,
        { method: 'GET' },
    );

    useEffect(() => {
        fetchData();
    }, [lat, lon]);

    const { now, days, windDirection } = useMemo(() => {
        const slots = forecastSlots(response);
        const current = slots.reduce<ForecastSlot | undefined>(
            (best, slot) =>
                !best || Math.abs(slot.time.diff(dayjs())) < Math.abs(best.time.diff(dayjs())) ? slot : best,
            undefined,
        );
        const today = dayjs().format('YYYY-MM-DD');
        const nextDays = byDay(slots)
            .filter(([day]) => day > today)
            .slice(0, 3)
            .map(([day, list]) => {
                const temps = list.map((s) => s.temperature).filter((t): t is number => t !== undefined);
                return {
                    label: dayjs(day).format('ddd'),
                    high: temps.length ? Math.round(Math.max(...temps)) : undefined,
                    low: temps.length ? Math.round(Math.min(...temps)) : undefined,
                    rain: Math.round(Math.max(0, ...list.map((s) => s.rainChance ?? 0)) * 100),
                };
            });
        return { now: current, days: nextDays, windDirection: compassPoint(current?.windDirection) };
    }, [response]);

    return (
        <TodayCard icon={<CloudIcon />} title="Weather" to="/weather-data" linkLabel="Forecast" loading={loading}>
            {error && <LoadError what="the weather forecast" error={error} onRetry={() => fetchData()} />}
            {!error && response && !now && (
                <Typography color="text.secondary">No forecast is available for this parcel right now.</Typography>
            )}
            {!error && now && (
                <>
                    <Stack direction="row" alignItems="baseline" spacing={1.5} flexWrap="wrap" useFlexGap>
                        <Typography component="p" sx={{ fontSize: '2.5rem', fontWeight: 700, lineHeight: 1 }}>
                            {now.temperature !== undefined ? `${Math.round(now.temperature)}°C` : '–'}
                        </Typography>
                        <Typography color="text.secondary">around {now.time.format('HH:mm')}</Typography>
                    </Stack>
                    <Typography>
                        Chance of rain {Math.round((now.rainChance ?? 0) * 100)}% · Wind {windMsToKmh(now.windSpeed)}{' '}
                        km/h{windDirection ? ` from ${windDirection}` : ''}
                    </Typography>
                    {days.length > 0 && (
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: `repeat(${days.length}, 1fr)`,
                                gap: 1,
                                pt: 1.5,
                                borderTop: 1,
                                borderColor: 'divider',
                                mt: 'auto',
                            }}
                        >
                            {days.map((day) => (
                                <Box key={day.label} sx={{ textAlign: 'center' }}>
                                    <Typography variant="body2" color="text.secondary">
                                        {day.label}
                                    </Typography>
                                    <Typography sx={{ fontWeight: 600 }}>
                                        {day.high ?? '–'}° / {day.low ?? '–'}°
                                    </Typography>
                                    <Typography
                                        variant="body2"
                                        color="text.secondary"
                                        sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.25 }}
                                    >
                                        <WaterDropOutlinedIcon sx={{ fontSize: 16 }} aria-hidden /> {day.rain}%
                                    </Typography>
                                </Box>
                            ))}
                        </Box>
                    )}
                </>
            )}
        </TodayCard>
    );
};

export default WeatherCard;
