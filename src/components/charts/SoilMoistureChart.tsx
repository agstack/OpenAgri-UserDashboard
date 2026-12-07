import { useMemo } from 'react';
import { alpha, Box, Stack, Theme, Typography, useMediaQuery, useTheme } from '@mui/material';
import { LineChart } from '@mui/x-charts/LineChart';
import { ChartsReferenceLine } from '@mui/x-charts/ChartsReferenceLine';
import { useDrawingArea, useXScale, useYScale } from '@mui/x-charts/hooks';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { DatasetResponse, DatasetRow } from '@models/SoilMoisture';
import StatusChip, { StatusLevel } from '@components/shared/StatusChip/StatusChip';

dayjs.extend(utc);

const DEPTHS = [10, 20, 30, 40, 50, 60].map((cm) => ({ key: `soil_moisture_${cm}`, cm }));

/**
 * Shallow to deep, light to dark. The depths a dataset has are spread over the whole ramp,
 * so two depths get the lightest and the darkest blue rather than two neighbouring ones.
 */
const DEPTH_RAMP = ['#4A8BD4', '#2F72C0', '#2B64A8', '#1F4C82', '#173B66', '#0F2A4A'];
// Dark mode: the same order on dark cards, every blue at least 3.7:1 against them.
const DEPTH_RAMP_DARK = ['#C3DCF7', '#9FC6F0', '#7EB0E8', '#6198DC', '#4E86D0', '#3F76C2'];
const depthColour = (index: number, count: number, single: string, ramp: string[]) =>
    count === 1 ? single : ramp[Math.round((index * (ramp.length - 1)) / (count - 1))];

const IRRIGATION_COLOR = '#1D6FA8'; // the calendar's irrigation colour
const IRRIGATION_COLOR_DARK = '#6FB1E4';

/**
 * How much each depth counts in the root-zone average: the same weights the irrigation service uses
 * (GLOBAL_WEIGHTS in its settings) when it estimates field capacity, stress level and wilting point.
 * Those thresholds describe this average, so it is the average, not each depth, that is compared with them.
 */
const ROOT_ZONE_WEIGHTS: Record<number, number> = { 10: 0.15, 20: 0.2, 30: 0.2, 40: 0.15, 50: 0.15, 60: 0.15 };
const ROOT_ZONE_COLOR = '#B45309';
const ROOT_ZONE_COLOR_DARK = '#F0A04B';

/** The chart's own colours for the current mode (on dark cards the light-mode navies would disappear). */
const chartColours = (theme: Theme) =>
    theme.palette.mode === 'dark'
        ? {
              ramp: DEPTH_RAMP_DARK,
              irrigation: IRRIGATION_COLOR_DARK,
              rootZone: ROOT_ZONE_COLOR_DARK,
              // Multiplying a tint onto a dark card would turn it black: a see-through amber instead.
              band: alpha(theme.palette.warning.main, 0.16),
              bandEdge: alpha(theme.palette.warning.main, 0.5),
              bandBlend: 'normal' as const,
          }
        : {
              ramp: DEPTH_RAMP,
              irrigation: IRRIGATION_COLOR,
              rootZone: ROOT_ZONE_COLOR,
              band: theme.palette.warning.light,
              bandEdge: '#E8D5B5',
              bandBlend: 'multiply' as const,
          };

type Zone = 'belowWilting' | 'belowStress' | 'enough' | 'aboveCapacity';

const ZONES: Record<Zone, { level: StatusLevel; chip: string }> = {
    belowWilting: { level: 'bad', chip: 'Below wilting point' },
    belowStress: { level: 'caution', chip: 'Below stress level' },
    enough: { level: 'good', chip: 'Enough water' },
    aboveCapacity: { level: 'info', chip: 'Above field capacity' },
};

interface Thresholds {
    capacity: number;
    stress: number;
    wilting: number;
}

/** Where a reading (in %) sits against the soil's thresholds (in %). */
const zoneOf = (value: number, t: Thresholds): Zone =>
    value < t.wilting
        ? 'belowWilting'
        : value < t.stress
          ? 'belowStress'
          : value > t.capacity
            ? 'aboveCapacity'
            : 'enough';

// One decimal, like the readings: rounded to whole numbers, a 3.0 % reading could sit "below" a 3 % stress level.
const percent = (fraction: number) => `${(fraction * 100).toFixed(1)}%`;
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** Shades the band between two moisture levels (here: wilting point and stress level). */
const ShadedBand = ({ from, to }: { from: number; to: number }) => {
    const { left, width } = useDrawingArea();
    const y = useYScale();
    const top = Math.min(y(from) as number, y(to) as number);
    const height = Math.abs((y(from) as number) - (y(to) as number));
    const theme = useTheme();
    const { band, bandBlend } = chartColours(theme);
    return <rect x={left} y={top} width={width} height={height} fill={band} style={{ mixBlendMode: bandBlend }} />;
};

/** A water drop, its tip at (x, y), 8 px wide and 12 px tall. */
const dropPath = (x: number, y: number) =>
    `M ${x} ${y} C ${x + 1} ${y + 3} ${x + 4} ${y + 5} ${x + 4} ${y + 8} A 4 4 0 0 1 ${x - 4} ${y + 8} C ${x - 4} ${y + 5} ${x - 1} ${y + 3} ${x} ${y} Z`;

/** Irrigation days as drops above the plot, with a faint line down to the readings. */
const IrrigationMarks = ({ days }: { days: dayjs.Dayjs[] }) => {
    const { top, height } = useDrawingArea();
    const x = useXScale();
    const { irrigation } = chartColours(useTheme());
    return (
        <g>
            {days.map((day) => {
                const cx = x(day.toDate()) as number;
                if (!Number.isFinite(cx)) return null;
                return (
                    <g key={day.valueOf()}>
                        <line
                            x1={cx}
                            x2={cx}
                            y1={top}
                            y2={top + height}
                            stroke={irrigation}
                            strokeOpacity={0.22}
                            strokeWidth={1}
                            shapeRendering="crispEdges"
                        />
                        <path d={dropPath(cx, top - 15)} fill={irrigation}>
                            <title>{`Heavy watering (rain or irrigation), ${day.format('D MMM YYYY')}`}</title>
                        </path>
                    </g>
                );
            })}
        </g>
    );
};

interface MarginLabel {
    value: number;
    text: string;
    color: string;
    width: number;
    dash?: string;
}

/**
 * Names in the right margin, where nothing else is drawn: each depth at the end of its line and
 * each threshold at the end of its line. Labels that would touch are moved apart, and a short
 * stub in the line's own style joins each label to its line.
 */
const MarginLabels = ({ items }: { items: MarginLabel[] }) => {
    const { left, width, top, height } = useDrawingArea();
    const y = useYScale();
    const theme = useTheme();
    const gap = 15;
    const placed = items
        .map((item) => ({ ...item, from: y(item.value) as number }))
        .filter((item) => Number.isFinite(item.from))
        .sort((a, b) => a.from - b.from)
        .map((item) => ({ ...item, at: item.from }));
    for (let i = 1; i < placed.length; i++) placed[i].at = Math.max(placed[i].at, placed[i - 1].at + gap);
    const bottom = top + height;
    if (placed.length && placed[placed.length - 1].at > bottom) {
        placed[placed.length - 1].at = bottom;
        for (let i = placed.length - 2; i >= 0; i--) placed[i].at = Math.min(placed[i].at, placed[i + 1].at - gap);
    }
    const x0 = left + width;
    return (
        <g>
            {placed.map((item) => (
                <g key={item.text}>
                    <path
                        d={`M ${x0} ${item.from} L ${x0 + 6} ${item.from} L ${x0 + 10} ${item.at} L ${x0 + 14} ${item.at}`}
                        fill="none"
                        stroke={item.color}
                        strokeWidth={item.width}
                        strokeDasharray={item.dash}
                    />
                    <text
                        x={x0 + 18}
                        y={item.at}
                        dominantBaseline="central"
                        fontSize={12}
                        fontWeight={600}
                        fill={theme.palette.text.secondary}
                    >
                        {item.text}
                    </text>
                </g>
            ))}
        </g>
    );
};

/** A small line sample for the key above the chart. */
const LineSwatch = ({ color, width = 2, dash }: { color: string; width?: number; dash?: string }) => (
    <svg width="18" height="10" aria-hidden="true" style={{ flex: 'none' }}>
        <line x1="1" x2="17" y1="5" y2="5" stroke={color} strokeWidth={width} strokeDasharray={dash} />
    </svg>
);

const KeyItem = ({ swatch, label }: { swatch: React.ReactNode; label: string }) => (
    <Stack direction="row" spacing={0.75} alignItems="center" component="li">
        {swatch}
        <Typography variant="body2" component="span">
            {label}
        </Typography>
    </Stack>
);

/**
 * How the irrigation service set the thresholds, in words. Older services don't say, and used the
 * chosen soil type only when the readings were not enough to estimate them.
 */
const thresholdBasis = (data: DatasetResponse, soilChosen: boolean): string => {
    if (data.soil_type_used === undefined) {
        return `The irrigation service estimates them from the readings themselves${soilChosen ? '; the chosen soil type is used only when the readings are not enough for that' : ''}.`;
    }
    if (data.soil_type_used) {
        // The share of the water between field capacity and wilting point plants use before stress sets in.
        const available = data.field_capacity - data.wilting_point;
        const used = available > 0 ? Math.round(((data.field_capacity - data.stress_level) / available) * 100) : 50;
        const stress =
            used === 50
                ? 'the stress level lies halfway between the two, where plants have used half the water they can reach'
                : `the stress level lies where plants have used ${used} % of the water between the two`;
        return data.field_capacity_measured
            ? `Field capacity is measured from the readings (the moisture once rain has drained). The wilting point keeps the chosen soil type's ratio to field capacity, and ${stress}.`
            : `The readings hold no rain large enough to measure field capacity, so field capacity and wilting point come from the chosen soil type, and ${stress}.`;
    }
    if (soilChosen) {
        return "The chosen soil type's wilting point is not below its field capacity, so it was not used: the irrigation service estimates the thresholds from the readings themselves.";
    }
    return 'The irrigation service estimates them from the readings themselves; choose a soil type to base the wilting point and stress level on your soil.';
};

/**
 * Soil moisture per depth over time, with the root zone's thresholds and the estimated
 * heavy watering days (the irrigation service's "high-dose irrigation" days: its field gauge can't tell
 * rain from sprinklers, so they are not called irrigation here), exactly as the service returns them. Above the chart,
 * in words: where the latest readings stand, and how often the soil was too dry or too wet.
 */
const SoilMoistureChart = ({ data, soilChosen = false }: { data: DatasetResponse; soilChosen?: boolean }) => {
    const theme = useTheme();
    const isPhone = useMediaQuery(theme.breakpoints.down('sm'));
    const thresholdColor = theme.palette.text.secondary;
    const singleDepthColor = theme.palette.primary.main;
    const colours = chartColours(theme);

    const thresholds: Thresholds = {
        capacity: data.field_capacity * 100,
        stress: data.stress_level * 100,
        wilting: data.wilting_point * 100,
    };

    const { dates, series, rootZone, latest, days, range } = useMemo(() => {
        const points = [...data.data_points].sort((a, b) => dayjs.utc(a.date).valueOf() - dayjs.utc(b.date).valueOf());
        // A 0 means "no reading" in these datasets; it is left out rather than drawn as dry soil.
        const valueOf = (p: DatasetRow, key: string) => {
            const v = Number(p[key]);
            return Number.isFinite(v) && v !== 0 ? v : null;
        };
        const present = DEPTHS.map((depth) => ({ ...depth, values: points.map((p) => valueOf(p, depth.key)) })).filter(
            (depth) => depth.values.some((v) => v !== null),
        );
        const withColours = present.map((depth, i) => ({
            ...depth,
            color: depthColour(i, present.length, singleDepthColor, colours.ramp),
        }));

        // The root-zone average at each time: the weighted mean of the depths read then.
        const rootZone = points.map((_, i) => {
            let sum = 0;
            let weight = 0;
            for (const depth of withColours) {
                const v = depth.values[i];
                const w = ROOT_ZONE_WEIGHTS[depth.cm] ?? 0;
                if (v !== null && w > 0) {
                    sum += v * w;
                    weight += w;
                }
            }
            return weight > 0 ? sum / weight : null;
        });

        // Each calendar day with readings, and the zones the root-zone average fell in that day.
        const byDay = new Map<string, Zone[]>();
        points.forEach((p, i) => {
            const v = rootZone[i];
            if (v === null) return;
            const zone = zoneOf(v, {
                capacity: data.field_capacity * 100,
                stress: data.stress_level * 100,
                wilting: data.wilting_point * 100,
            });
            const day = dayjs.utc(p.date).format('YYYY-MM-DD');
            byDay.set(day, [...(byDay.get(day) ?? []), zone]);
        });
        const zoneDays = (zone: Zone) => [...byDay.values()].filter((zones) => zones.includes(zone)).length;

        const allValues = withColours.flatMap((d) => d.values.filter((v): v is number => v !== null));
        const lastIndex = rootZone
            .map((v, i) => (v !== null ? i : -1))
            .filter((i) => i >= 0)
            .pop();
        const last = lastIndex !== undefined ? points[lastIndex] : undefined;
        const dayKeys = [...byDay.keys()];
        return {
            dates: points.map((p) => dayjs.utc(p.date).toDate()),
            series: withColours,
            rootZone,
            latest: last &&
                lastIndex !== undefined && {
                    date: dayjs.utc(last.date),
                    rootZone: rootZone[lastIndex] as number,
                    readings: withColours
                        .map((d) => ({ cm: d.cm, value: valueOf(last, d.key) }))
                        .filter((r): r is { cm: number; value: number } => r.value !== null),
                },
            days: {
                total: byDay.size,
                first: dayKeys.length ? dayjs.utc(dayKeys[0]) : undefined,
                last: dayKeys.length ? dayjs.utc(dayKeys[dayKeys.length - 1]) : undefined,
                belowStress: [...byDay.values()].filter(
                    (zones) => zones.includes('belowStress') || zones.includes('belowWilting'),
                ).length,
                belowWilting: zoneDays('belowWilting'),
                aboveCapacity: zoneDays('aboveCapacity'),
            },
            range: allValues.reduce((r, v) => ({ low: Math.min(r.low, v), high: Math.max(r.high, v) }), {
                low: Infinity,
                high: -Infinity,
            }),
        };
    }, [data, singleDepthColor, colours.ramp]);

    const irrigationDays = data.high_dose_irrigation_days.map((d) => dayjs.utc(d));

    if (series.length === 0) {
        return <Typography color="text.secondary">This dataset has no soil moisture readings.</Typography>;
    }

    // Start the scale a little below the wilting point or the lowest reading, not at 0, so the
    // thresholds and the dips get the room; the axis shows where it starts.
    const yMin = Math.max(0, Math.floor((Math.min(range.low, thresholds.wilting) - 2) / 5) * 5);
    const yMax = Math.ceil((Math.max(range.high, thresholds.capacity) + 1) / 5) * 5;

    const thresholdLines = [
        { name: 'Field capacity', value: thresholds.capacity, dash: undefined },
        { name: 'Stress level', value: thresholds.stress, dash: '6 4' },
        { name: 'Wilting point', value: thresholds.wilting, dash: '2 3' },
    ];
    const lastValueOf = (values: (number | null)[]) => [...values].reverse().find((v): v is number => v !== null);
    const marginLabels: MarginLabel[] = [
        ...thresholdLines.map((t) => ({
            value: t.value,
            text: isPhone ? `${t.value.toFixed(1)}%` : `${t.name} ${t.value.toFixed(1)}%`,
            color: thresholdColor,
            width: 1.5,
            dash: t.dash,
        })),
        ...series.flatMap((depth) => {
            const value = lastValueOf(depth.values);
            return value === undefined ? [] : [{ value, text: `${depth.cm} cm`, color: depth.color, width: 2 }];
        }),
        ...(() => {
            const value = lastValueOf(rootZone);
            return value === undefined ? [] : [{ value, text: 'Root zone', color: colours.rootZone, width: 3 }];
        })(),
    ];

    const zoneNow = latest ? zoneOf(latest.rootZone, thresholds) : undefined;
    const period =
        days.first && days.last ? ` (${days.first.format('D MMM')} – ${days.last.format('D MMM YYYY')})` : '';

    return (
        <Stack spacing={2}>
            {zoneNow && latest && (
                <Box>
                    <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 600, mb: 1 }}>
                        Latest reading, {latest.date.format('D MMMM YYYY')}
                    </Typography>
                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                        <Typography component="span">
                            <strong>Root zone {latest.rootZone.toFixed(1)}%</strong>
                        </Typography>
                        <StatusChip level={ZONES[zoneNow].level} label={ZONES[zoneNow].chip} size="small" />
                    </Stack>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        By depth: {latest.readings.map((r) => `${r.cm} cm ${r.value.toFixed(1)}%`).join(' \u00b7 ')}
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                        {days.belowStress === 0 && days.aboveCapacity === 0 ? (
                            <>
                                Over the {plural(days.total, 'day', 'days')} with readings{period}, the root zone stayed
                                between the stress level and field capacity.
                            </>
                        ) : (
                            <>
                                Over the {plural(days.total, 'day', 'days')} with readings{period}, the root zone was
                                {days.belowStress > 0 && (
                                    <>
                                        {' '}
                                        below the stress level on{' '}
                                        <strong>{plural(days.belowStress, 'day', 'days')}</strong>
                                        {days.belowWilting > 0 && (
                                            <> ({days.belowWilting} of them below the wilting point)</>
                                        )}
                                    </>
                                )}
                                {days.belowStress > 0 && days.aboveCapacity > 0 && ' and'}
                                {days.aboveCapacity > 0 && (
                                    <>
                                        {' '}
                                        above field capacity on{' '}
                                        <strong>{plural(days.aboveCapacity, 'day', 'days')}</strong>
                                    </>
                                )}
                                .
                                {days.aboveCapacity > 0 && (
                                    <> Above field capacity the soil can't hold the extra water, and it drains away.</>
                                )}
                            </>
                        )}
                    </Typography>
                </Box>
            )}

            <Stack
                direction="row"
                flexWrap="wrap"
                useFlexGap
                component="ul"
                aria-label="Key"
                sx={{ listStyle: 'none', p: 0, m: 0, columnGap: 2, rowGap: 0.5 }}
            >
                <KeyItem swatch={<LineSwatch color={colours.rootZone} width={3} />} label="Root zone (average)" />
                {series.map((depth) => (
                    <KeyItem key={depth.key} swatch={<LineSwatch color={depth.color} />} label={`${depth.cm} cm`} />
                ))}
                {isPhone &&
                    thresholdLines.map((t) => (
                        <KeyItem
                            key={t.name}
                            swatch={<LineSwatch color={thresholdColor} width={1.5} dash={t.dash} />}
                            label={t.name}
                        />
                    ))}
                <KeyItem
                    swatch={
                        <svg width="18" height="12" aria-hidden="true" style={{ flex: 'none' }}>
                            <rect x="1" y="1" width="16" height="10" fill={colours.band} stroke={colours.bandEdge} />
                        </svg>
                    }
                    label="Stress band"
                />
                {irrigationDays.length > 0 && (
                    <KeyItem
                        swatch={
                            <svg width="12" height="14" aria-hidden="true" style={{ flex: 'none' }}>
                                <path d={dropPath(6, 1)} fill={colours.irrigation} />
                            </svg>
                        }
                        label="Heavy watering (rain or irrigation)"
                    />
                )}
            </Stack>

            <Box sx={{ width: '100%', minWidth: 0 }}>
                <LineChart
                    height={isPhone ? 300 : 380}
                    margin={{ left: 8, right: isPhone ? 64 : 140, top: 22, bottom: 8 }}
                    grid={{ horizontal: true }}
                    hideLegend
                    xAxis={[
                        {
                            data: dates,
                            scaleType: 'time',
                            // Start at the first reading and end at the last, not at rounded dates around them.
                            domainLimit: 'strict',
                            valueFormatter: (value: Date, context) =>
                                context.location === 'tooltip'
                                    ? dayjs.utc(value).format('ddd D MMMM YYYY')
                                    : dayjs.utc(value).format('D MMM'),
                        },
                    ]}
                    yAxis={[{ label: 'Soil moisture (%)', min: yMin, max: yMax, width: 56 }]}
                    series={series
                        .map((depth) => ({
                            id: depth.key,
                            label: `${depth.cm} cm`,
                            data: depth.values,
                            color: depth.color,
                            showMark: false,
                            connectNulls: true,
                            valueFormatter: (v: number | null) => (v === null ? 'no reading' : `${v.toFixed(1)}%`),
                        }))
                        .concat([
                            {
                                id: 'root-zone',
                                label: 'Root zone (average)',
                                data: rootZone,
                                color: colours.rootZone,
                                showMark: false,
                                connectNulls: true,
                                valueFormatter: (v: number | null) => (v === null ? 'no reading' : `${v.toFixed(1)}%`),
                            },
                        ])}
                    sx={{ '& .MuiLineElement-series-root-zone': { strokeWidth: 3 } }}
                >
                    <ShadedBand from={thresholds.wilting} to={thresholds.stress} />
                    <IrrigationMarks days={irrigationDays} />
                    {thresholdLines.map((t) => (
                        <ChartsReferenceLine
                            key={t.name}
                            y={t.value}
                            lineStyle={{ stroke: thresholdColor, strokeWidth: 1.5, strokeDasharray: t.dash }}
                        />
                    ))}
                    <MarginLabels items={marginLabels} />
                </LineChart>
            </Box>

            <Stack spacing={1}>
                <Typography variant="body2">
                    <strong>Thresholds for the root-zone average:</strong> field capacity {percent(data.field_capacity)}{' '}
                    · stress level {percent(data.stress_level)} · wilting point {percent(data.wilting_point)}.{' '}
                    {thresholdBasis(data, soilChosen)} The stress band lies between the wilting point and the stress
                    level; single depths can sit above or below the thresholds while the root zone as a whole is fine.
                </Typography>
                <Typography variant="body2">
                    <strong>Heavy watering days:</strong>{' '}
                    {irrigationDays.length
                        ? `${irrigationDays.length}, marked with drops above the chart: ${irrigationDays.map((d) => d.format('D MMM YYYY')).join(', ')}.`
                        : 'none in this dataset.'}{' '}
                    Days with 5 mm or more in the file's rain gauge (the gauge in the field can't tell rain from
                    sprinklers), and days the soil got clearly wetter with nothing in the gauge, as drip lines do.
                </Typography>
            </Stack>
        </Stack>
    );
};

export default SoilMoistureChart;
