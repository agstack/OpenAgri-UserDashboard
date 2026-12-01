import { useMemo } from "react";
import { Box, Stack, Typography, useMediaQuery, useTheme } from "@mui/material";
import { LineChart } from "@mui/x-charts/LineChart";
import { ChartsReferenceLine } from "@mui/x-charts/ChartsReferenceLine";
import { useDrawingArea, useYScale } from "@mui/x-charts/hooks";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import { DatasetResponse, DatasetRow } from "@models/SoilMoisture";

dayjs.extend(utc);

/** Shallow to deep, light to dark: the order reads from the colours. */
const DEPTHS = [
    { key: 'soil_moisture_10', cm: 10, color: '#4A8BD4' },
    { key: 'soil_moisture_20', cm: 20, color: '#2F72C0' },
    { key: 'soil_moisture_30', cm: 30, color: '#2B64A8' },
    { key: 'soil_moisture_40', cm: 40, color: '#1F4C82' },
    { key: 'soil_moisture_50', cm: 50, color: '#173B66' },
    { key: 'soil_moisture_60', cm: 60, color: '#0F2A4A' },
] as const;

const THRESHOLD_COLOR = '#505B66';
const IRRIGATION_COLOR = '#505B66';
const BAND_COLOR = '#FDF0DC';

/** Shades the band between two moisture levels (here: wilting point and stress level). */
const ShadedBand = ({ from, to }: { from: number; to: number }) => {
    const { left, width } = useDrawingArea();
    const y = useYScale();
    const top = Math.min(y(from) as number, y(to) as number);
    const height = Math.abs((y(from) as number) - (y(to) as number));
    return <rect x={left} y={top} width={width} height={height} fill={BAND_COLOR} style={{ mixBlendMode: 'multiply' }} />;
};

const percent = (fraction: number) => `${Math.round(fraction * 100)}%`;

/**
 * Soil moisture per depth over time, with the soil type's thresholds and the estimated
 * high-dose irrigation days, exactly as the irrigation service returns them.
 */
const SoilMoistureChart = ({ data, soilChosen = false }: { data: DatasetResponse; soilChosen?: boolean }) => {
    const theme = useTheme();
    const isPhone = useMediaQuery(theme.breakpoints.down('sm'));

    const { dates, series, latest } = useMemo(() => {
        const points = [...data.data_points].sort((a, b) => dayjs.utc(a.date).valueOf() - dayjs.utc(b.date).valueOf());
        const dateList = points.map((p) => dayjs.utc(p.date).toDate());
        // A 0 means "no reading" in these datasets; it is left out rather than drawn as dry soil.
        const valueOf = (p: DatasetRow, key: string) => {
            const v = Number(p[key]);
            return Number.isFinite(v) && v !== 0 ? v : null;
        };
        const withData = DEPTHS
            .map((depth) => ({ ...depth, values: points.map((p) => valueOf(p, depth.key)) }))
            .filter((depth) => depth.values.some((v) => v !== null));
        const last = points.length ? points[points.length - 1] : undefined;
        return {
            dates: dateList,
            series: withData,
            latest: last && {
                date: dayjs.utc(last.date),
                readings: withData.map((d) => ({ cm: d.cm, value: valueOf(last, d.key) })).filter((r) => r.value !== null),
            },
        };
    }, [data]);

    const thresholds = [
        { label: 'Field capacity', value: data.field_capacity * 100, dash: undefined },
        { label: 'Stress level', value: data.stress_level * 100, dash: '6 4' },
        { label: 'Wilting point', value: data.wilting_point * 100, dash: '2 3' },
    ];
    const irrigationDays = data.high_dose_irrigation_days.map((d) => dayjs.utc(d));

    if (series.length === 0) {
        return <Typography color="text.secondary">This dataset has no soil moisture readings.</Typography>;
    }

    return (
        <Stack spacing={2}>
            <Box sx={{ width: '100%', minWidth: 0 }}>
                <LineChart
                    height={isPhone ? 300 : 380}
                    margin={{ left: 8, right: 28, top: 16, bottom: 8 }}
                    grid={{ horizontal: true }}
                    xAxis={[{
                        data: dates,
                        scaleType: 'time',
                        valueFormatter: (value: Date, context) => context.location === 'tooltip'
                            ? dayjs.utc(value).format('ddd D MMMM YYYY')
                            : dayjs.utc(value).format('D MMM'),
                    }]}
                    yAxis={[{ label: 'Soil moisture (%)', min: 0, width: 56 }]}
                    series={series.map((depth) => ({
                        id: depth.key,
                        label: `${depth.cm} cm`,
                        data: depth.values.map((v) => (v === null ? null : v)),
                        color: depth.color,
                        showMark: false,
                        connectNulls: true,
                        valueFormatter: (v: number | null) => (v === null ? 'no reading' : `${v.toFixed(1)}%`),
                    }))}
                    slotProps={{ legend: { position: { vertical: 'top', horizontal: 'start' } } }}
                >
                    <ShadedBand from={data.wilting_point * 100} to={data.stress_level * 100} />
                    {irrigationDays.map((day) => (
                        <ChartsReferenceLine
                            key={day.valueOf()}
                            x={day.toDate()}
                            lineStyle={{ stroke: IRRIGATION_COLOR, strokeDasharray: '4 4', strokeWidth: 1, shapeRendering: 'crispEdges' }}
                        />
                    ))}
                    {thresholds.map((t) => (
                        <ChartsReferenceLine
                            key={t.label}
                            y={t.value}
                            label={`${t.label} ${Math.round(t.value)}%`}
                            labelAlign="start"
                            lineStyle={{ stroke: THRESHOLD_COLOR, strokeWidth: 1.5, strokeDasharray: t.dash }}
                            labelStyle={{ fontSize: 12, fill: THRESHOLD_COLOR, fontWeight: 600, stroke: '#FFFFFF', strokeWidth: 4, paintOrder: 'stroke', strokeLinejoin: 'round' }}
                        />
                    ))}
                </LineChart>
            </Box>

            <Stack spacing={1}>
                <Typography variant="body2">
                    <strong>{soilChosen ? 'Thresholds for the chosen soil type:' : 'Thresholds:'}</strong> field capacity {percent(data.field_capacity)} · stress level {percent(data.stress_level)} · wilting point {percent(data.wilting_point)}.
                    {' '}The shaded band lies between the wilting point and the stress level.
                </Typography>
                <Typography variant="body2">
                    <strong>High-dose irrigation days (estimated):</strong>{' '}
                    {irrigationDays.length
                        ? `${irrigationDays.length}, shown as dashed vertical lines: ${irrigationDays.map((d) => d.format('D MMM YYYY')).join(', ')}.`
                        : 'none in this dataset.'}
                </Typography>
                {latest && latest.readings.length > 0 && (
                    <Typography variant="body2">
                        <strong>Latest reading ({latest.date.format('D MMMM YYYY')}):</strong>{' '}
                        {latest.readings.map((r) => `${r.cm} cm ${r.value!.toFixed(1)}%`).join(' · ')}.
                    </Typography>
                )}
            </Stack>
        </Stack>
    );
};

export default SoilMoistureChart;
