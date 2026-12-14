import ContentGuard from '@components/shared/ContentGuard/ContentGuard';
import GenericSelect from '@components/shared/GenericSelect/GenericSelect';
import { useSession } from '@contexts/SessionContext';
import useFetch from '@hooks/useFetch';
import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    FormControlLabel,
    lighten,
    Skeleton,
    Stack,
    Switch,
    TextField,
    ToggleButton,
    ToggleButtonGroup,
    Typography,
    useTheme,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import dayjs, { Dayjs } from 'dayjs';
import RiskByDayTable from '@components/charts/RiskByDayTable';
import RiskModelSources from '@components/shared/ModelSource/RiskModelSources';
import LoadError from '@components/shared/LoadError/LoadError';
import { useEffect, useState } from 'react';
import { ThreatModel } from '@models/ThreatModel';
import { FuzzyRiskForecastResponse } from '@models/FuzzyRiskForecast';
import { LineChart } from '@mui/x-charts';
import useParcelRiskModels, { cropList } from '@hooks/useParcelRiskModels';
import { isElevated } from '@utils/riskClasses';

const MIN_DAYS_AHEAD = 1;
const MAX_DAYS_AHEAD = 14;
const DEFAULT_DAYS_AHEAD = 7;
/** Past period: at most this many days (both ends counted), ending yesterday at the latest; as the service allows. */
const MAX_PAST_DAYS = 92;
const DEFAULT_PAST_DAYS = 14;

type Period = 'ahead' | 'past';

/** Why a past period can't be asked for, or null. */
const pastProblem = (from: Dayjs | null, to: Dayjs | null): string | null => {
    const yesterday = dayjs().subtract(1, 'day').startOf('day');
    if (!from || !to || !from.isValid() || !to.isValid()) return 'Choose both dates.';
    if (to.isAfter(yesterday, 'day'))
        return 'The period must end yesterday at the latest; for today and the days ahead, choose "Coming days".';
    if (from.isAfter(to, 'day')) return 'From must be on or before To.';
    const days = to.diff(from, 'day') + 1;
    if (days > MAX_PAST_DAYS) return `Choose at most ${MAX_PAST_DAYS} days; this is ${days}.`;
    return null;
};

interface ThreatSeries {
    threatModelId: string;
    label: string;
    scientific: string;
    /** Rated Moderate or worse by the service on at least one day. */
    notable: boolean;
    data: (number | null)[];
}

/** Ten distinct colours, so lines do not repeat a colour until the tenth risk. */
const SERIES_COLORS = [
    '#4E79A7',
    '#F28E2B',
    '#E15759',
    '#76B7B2',
    '#59A14F',
    '#EDC948',
    '#B07AA1',
    '#FF9DA7',
    '#9C755F',
    '#79706E',
];
// On dark cards a quarter lighter: 5.7-11.8:1 instead of 3.5-10.5:1.
const SERIES_COLORS_DARK = SERIES_COLORS.map((colour) => lighten(colour, 0.25));

interface ChartData {
    dates: string[];
    series: ThreatSeries[];
}

const RiskForecastPage = () => {
    const seriesColors = useTheme().palette.mode === 'dark' ? SERIES_COLORS_DARK : SERIES_COLORS;

    const { session } = useSession();

    const [selectedThreatModelIds, setSelectedThreatModelIds] = useState<string[]>([]);
    const [daysAhead, setDaysAhead] = useState<number>(DEFAULT_DAYS_AHEAD);
    // Coming days (forecast) or a past period (recorded weather), e.g. the last two weeks.
    const [period, setPeriod] = useState<Period>('ahead');
    const [pastFrom, setPastFrom] = useState<Dayjs | null>(dayjs().subtract(DEFAULT_PAST_DAYS, 'day'));
    const [pastTo, setPastTo] = useState<Dayjs | null>(dayjs().subtract(1, 'day'));
    const pastError = pastProblem(pastFrom, pastTo);
    const [scaleToMax, setScaleToMax] = useState<boolean>(false);
    const [showScores, setShowScores] = useState<boolean>(false);

    const [threatModels, setThreatModels] = useState<ThreatModel[]>([]);
    const [chartData, setChartData] = useState<ChartData | null>(null);

    const parcelId = session?.farm_parcel?.['@id'].split(':')[3];
    const risk = useParcelRiskModels(parcelId);
    const [preselectedFor, setPreselectedFor] = useState<string | undefined>();

    // Start with the risks for the parcel's own crops; people can add or remove any.
    useEffect(() => {
        if (!risk.ready || !parcelId || preselectedFor === parcelId) return;
        setSelectedThreatModelIds(risk.models.map((m) => m.id));
        setPreselectedFor(parcelId);
    }, [risk.ready, risk.models, parcelId]);

    const crops = cropList(risk.cropNames);
    const selectionHint = !risk.ready
        ? ''
        : risk.cropNames.length === 0
          ? 'No crop is recorded for this parcel, so no risks are chosen for it. Choose the risks to forecast, or leave the list empty for all.'
          : risk.models.length === 0
            ? `OpenAgri has no risk models for ${crops} yet. You can still choose other risks to forecast, or leave the list empty for all.`
            : `Chosen for this parcel's ${risk.cropNames.length > 1 ? 'crops' : 'crop'}: ${risk.models.length} risk${risk.models.length === 1 ? '' : 's'} of ${crops}. Add or remove any; an empty list means all risks.`;

    const { fetchData: fetchThreatModels, response: threatModelsResponse } = useFetch<ThreatModel[]>(
        'proxy/pdm/api/v1/threat-model/',
        { method: 'GET' },
    );

    const ahead = useFetch<FuzzyRiskForecastResponse>('proxy/pdm/api/v1/fuzzy-risk/fc/forecast/?format=json', {
        method: 'POST',
    });
    // The same risk from the weather recorded over a past period; stores nothing, so view-only accounts may use it.
    const past = useFetch<FuzzyRiskForecastResponse>('proxy/pdm/api/v1/fuzzy-risk/fc/historical/?format=json', {
        method: 'POST',
    });
    const active = period === 'ahead' ? ahead : past;
    const { response: forecastResponse, error: forecastError, loading: forecastLoading } = active;

    useEffect(() => {
        fetchThreatModels();
    }, []);

    useEffect(() => {
        if (Array.isArray(threatModelsResponse)) {
            setThreatModels(threatModelsResponse);
        }
    }, [threatModelsResponse]);

    const handleDisplayForecast = () => {
        if (!parcelId) return;
        const threats = selectedThreatModelIds.length > 0 ? { threat_model_ids: selectedThreatModelIds } : {};
        if (period === 'ahead') {
            ahead.fetchData({ body: { parcel_id: parcelId, days_ahead: daysAhead, ...threats } });
        } else if (!pastError && pastFrom && pastTo) {
            past.fetchData({
                body: {
                    parcel_id: parcelId,
                    from_date: pastFrom.format('YYYY-MM-DD'),
                    to_date: pastTo.format('YYYY-MM-DD'),
                    ...threats,
                },
            });
        }
    };

    useEffect(() => {
        if (!Array.isArray(forecastResponse)) {
            setChartData(null);
            return;
        }

        const dateSet = new Set<string>();
        const byThreatId = new Map<string, Map<string, number>>();
        const labelById = new Map<string, string>();
        const scientificById = new Map<string, string>();
        const notableIds = new Set<string>();

        forecastResponse.forEach((row) => {
            dateSet.add(row.date);
            // Match row back to selected threat model by common_name (response has no id).
            const matchingModel = threatModels.find(
                (tm) => tm.common_name === row.common_name && tm.scientific_name === row.scientific_name,
            );
            const key = matchingModel?.id ?? `${row.scientific_name}::${row.common_name}`;
            const label = row.common_name || row.scientific_name;
            labelById.set(key, label);
            scientificById.set(key, row.scientific_name);
            if (isElevated(row.risk_class)) notableIds.add(key);
            if (!byThreatId.has(key)) byThreatId.set(key, new Map());
            byThreatId.get(key)!.set(row.date, row.risk_score);
        });

        const dates = Array.from(dateSet).sort();
        const series: ThreatSeries[] = Array.from(byThreatId.entries()).map(([id, dateMap]) => ({
            threatModelId: id,
            label: labelById.get(id) ?? id,
            scientific: scientificById.get(id) ?? '',
            notable: notableIds.has(id),
            data: dates.map((d) => (dateMap.has(d) ? dateMap.get(d)! : null)),
        }));

        setChartData({ dates, series });
    }, [forecastResponse, threatModels]);

    const handleDaysAheadChange = (raw: string) => {
        const parsed = Number.parseInt(raw, 10);
        if (Number.isNaN(parsed)) {
            setDaysAhead(MIN_DAYS_AHEAD);
            return;
        }
        const clamped = Math.min(MAX_DAYS_AHEAD, Math.max(MIN_DAYS_AHEAD, parsed));
        setDaysAhead(clamped);
    };

    return (
        <>
            <ContentGuard condition={session?.farm_parcel}>
                <Box display={'flex'} flexDirection={'column'} gap={2}>
                    <GenericSelect<ThreatModel>
                        endpoint="proxy/pdm/api/v1/threat-model/"
                        data={threatModels}
                        label="Risks to include (leave empty for all)"
                        selectedValue={selectedThreatModelIds}
                        setSelectedValue={setSelectedThreatModelIds}
                        getOptionLabel={(item) => item.common_name || item.scientific_name}
                        getOptionValue={(item) => item.id}
                        multiple
                    />
                    {selectionHint && (
                        <Typography variant="body2" color="text.secondary" sx={{ mt: -1 }}>
                            {selectionHint}
                        </Typography>
                    )}
                    <ToggleButtonGroup
                        exclusive
                        size="small"
                        color="primary"
                        value={period}
                        onChange={(_, value: Period | null) => {
                            if (value) setPeriod(value);
                        }}
                        aria-label="Period"
                    >
                        <ToggleButton value="ahead">Coming days</ToggleButton>
                        <ToggleButton value="past">Past period</ToggleButton>
                    </ToggleButtonGroup>
                    {period === 'ahead' ? (
                        <TextField
                            type="number"
                            label="Days ahead"
                            value={daysAhead}
                            onChange={(e) => handleDaysAheadChange(e.target.value)}
                            slotProps={{ htmlInput: { min: MIN_DAYS_AHEAD, max: MAX_DAYS_AHEAD } }}
                            helperText={`Between ${MIN_DAYS_AHEAD} and ${MAX_DAYS_AHEAD} days`}
                        />
                    ) : (
                        <Stack spacing={1}>
                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                <DatePicker
                                    label="From"
                                    value={pastFrom}
                                    onChange={setPastFrom}
                                    disableFuture
                                    slotProps={{ textField: { fullWidth: true } }}
                                />
                                <DatePicker
                                    label="To"
                                    value={pastTo}
                                    onChange={setPastTo}
                                    maxDate={dayjs().subtract(1, 'day')}
                                    slotProps={{ textField: { fullWidth: true } }}
                                />
                            </Stack>
                            {pastError ? (
                                <Alert severity="warning">{pastError}</Alert>
                            ) : (
                                <Typography variant="body2" color="text.secondary">
                                    The risk the recorded weather brought each day, e.g. over the last two weeks. Up to{' '}
                                    {MAX_PAST_DAYS} days, ending yesterday at the latest.
                                </Typography>
                            )}
                        </Stack>
                    )}
                    <Box>
                        <Button
                            onClick={handleDisplayForecast}
                            variant="contained"
                            disabled={!session?.farm_parcel || forecastLoading || (period === 'past' && !!pastError)}
                        >
                            {period === 'ahead' ? 'Show risk forecast' : 'Show past risk'}
                        </Button>
                    </Box>
                    {forecastLoading && <Skeleton variant="rectangular" height={300} />}
                    {!forecastLoading &&
                        !forecastError &&
                        Array.isArray(forecastResponse) &&
                        forecastResponse.length > 0 && (
                            <Card>
                                <CardContent>
                                    <Stack spacing={1.5}>
                                        <div>
                                            <Typography variant="h6" component="h2">
                                                Risk by day
                                            </Typography>
                                            <Typography variant="body2" color="text.secondary">
                                                {period === 'ahead'
                                                    ? 'Levels as calculated by the pest and disease service for the chosen parcel. Most serious first.'
                                                    : `Levels from the weather recorded at the chosen parcel, ${pastFrom?.format('D MMM')} to ${pastTo?.format('D MMM YYYY')}, as calculated by the pest and disease service. Most serious first.`}
                                            </Typography>
                                        </div>
                                        <RiskByDayTable rows={forecastResponse} />
                                        <RiskModelSources rows={forecastResponse} models={threatModels} />
                                        <Box>
                                            <Button size="small" onClick={() => setShowScores((v) => !v)}>
                                                {showScores ? 'Hide risk scores' : 'Show risk scores (0–100)'}
                                            </Button>
                                        </Box>
                                    </Stack>
                                </CardContent>
                            </Card>
                        )}
                    {showScores &&
                        !forecastLoading &&
                        !forecastError &&
                        chartData &&
                        chartData.series.length > 0 &&
                        (() => {
                            // Only the risks the service rates Moderate or worse on at least one day; a chart of every
                            // risk (often 50 or more) cannot be read. The table above lists them all.
                            const shown = chartData.series.filter((s) => s.notable);
                            // Two different threats can share a common name; add the scientific name to tell them apart.
                            const labelCount = new Map<string, number>();
                            shown.forEach((s) => labelCount.set(s.label, (labelCount.get(s.label) ?? 0) + 1));
                            const labelOf = (s: ThreatSeries) =>
                                (labelCount.get(s.label) ?? 0) > 1 && s.scientific
                                    ? `${s.label} (${s.scientific})`
                                    : s.label;
                            const dataMax = shown.reduce((max, s) => {
                                const seriesMax = s.data.reduce<number>((m, v) => (v !== null && v > m ? v : m), 0);
                                return seriesMax > max ? seriesMax : max;
                            }, 0);
                            const yMax = scaleToMax ? Math.max(1, Math.ceil(dataMax)) : 100;
                            return (
                                <Card>
                                    <CardContent>
                                        <Box
                                            display={'flex'}
                                            alignItems={'center'}
                                            justifyContent={'space-between'}
                                            gap={2}
                                            flexWrap={'wrap'}
                                        >
                                            <Typography variant="h6" component="h2">
                                                Risk scores
                                            </Typography>
                                            <FormControlLabel
                                                control={
                                                    <Switch
                                                        checked={scaleToMax}
                                                        onChange={(_, checked) => setScaleToMax(checked)}
                                                    />
                                                }
                                                label="Scale to max value"
                                            />
                                        </Box>
                                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                                            {shown.length
                                                ? `Showing the ${shown.length} risk${shown.length === 1 ? '' : 's'} rated Moderate or worse on at least one day. ${chartData.series.length - shown.length} others stay Low or out of season and are left out.`
                                                : 'No risk is rated Moderate or worse in this period, so there is nothing to chart.'}
                                        </Typography>
                                        {shown.length > 0 && (
                                            <Box display={'flex'} flexDirection={'column'} gap={2} overflow={'auto'}>
                                                <LineChart
                                                    margin={{ right: 24 }}
                                                    grid={{ horizontal: true }}
                                                    colors={seriesColors}
                                                    series={shown.map((s) => ({
                                                        data: s.data,
                                                        label: labelOf(s),
                                                        connectNulls: true,
                                                        showMark: false,
                                                        curve: 'linear',
                                                        valueFormatter: (value) =>
                                                            value === null ? 'no data' : `${value.toFixed(0)}`,
                                                    }))}
                                                    xAxis={[
                                                        {
                                                            scaleType: 'point',
                                                            data: chartData.dates,
                                                            valueFormatter: (value: string, context) =>
                                                                context.location === 'tooltip'
                                                                    ? dayjs(value).format('dddd D MMMM YYYY')
                                                                    : dayjs(value).format('D MMM'),
                                                        },
                                                    ]}
                                                    yAxis={[
                                                        {
                                                            min: 0,
                                                            max: yMax,
                                                            label: 'Risk score (0–100)',
                                                        },
                                                    ]}
                                                    height={360}
                                                />
                                            </Box>
                                        )}
                                    </CardContent>
                                </Card>
                            );
                        })()}
                    {!forecastLoading && !forecastError && chartData && chartData.series.length === 0 && (
                        <Typography color="text.secondary">
                            {period === 'ahead'
                                ? 'No risk forecast is available for these choices. Try other risks or more days.'
                                : 'No risk is available for this period. Try other risks or another period.'}
                        </Typography>
                    )}
                    {!forecastLoading && forecastError && (
                        <LoadError
                            what={period === 'ahead' ? 'the risk forecast' : 'the past risk'}
                            error={forecastError}
                            onRetry={handleDisplayForecast}
                        />
                    )}
                </Box>
            </ContentGuard>
        </>
    );
};

export default RiskForecastPage;
