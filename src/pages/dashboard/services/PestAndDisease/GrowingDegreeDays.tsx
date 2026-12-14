import ContentGuard from '@components/shared/ContentGuard/ContentGuard';
import LoadError from '@components/shared/LoadError/LoadError';
import DateRangeSelect from '@components/shared/DateRangeSelect/DateRangeSelect';
import { dateRangeProblem } from '@utils/dateRangeValidation';
import { DateRangeIncomplete } from '@components/shared/DateRangeSelect/DateRangeSelect.types';
import GenericSelect from '@components/shared/GenericSelect/GenericSelect';
import { useSession } from '@contexts/SessionContext';
import useFetch from '@hooks/useFetch';
import { GDDModel } from '@models/GDD';
import { ModelSource } from '@utils/modelSource';
import ModelSourceLine from '@components/shared/ModelSource/ModelSourceLine';
import { PestModel, PestsResponseModel } from '@models/Pest';
import {
    alpha,
    Box,
    Button,
    Card,
    CardContent,
    Skeleton,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableRow,
    Typography,
    useTheme,
} from '@mui/material';
import { LineChart } from '@mui/x-charts/LineChart';
import { ChartsReferenceLine } from '@mui/x-charts/ChartsReferenceLine';
import dayjs, { Dayjs } from 'dayjs';
import { useMemo, useState } from 'react';

interface StageRow {
    start: number;
    end: number;
    descriptor: string;
    from?: Dayjs;
    to?: Dayjs;
    current: boolean;
}

interface PestDevelopment {
    name: string;
    description: string;
    source: ModelSource;
    base: number;
    points: { date: Date; value: number }[];
    stages: StageRow[];
    total: number;
    lastDate?: Dayjs;
    current?: StageRow;
    beyond: boolean;
}

/**
 * The stage lines to draw on the chart, and which of them get a label: a label only when its line is
 * far enough from the last labelled one, so labels never sit on top of each other.
 */
const labelledStages = (pest: PestDevelopment) => {
    const top = Math.max(pest.total, 1);
    const minGap = top * 0.07;
    let lastLabelled = -Infinity;
    return pest.stages
        .filter((stage) => stage.start > 0 && stage.start <= top * 1.05)
        .map((stage) => {
            const labelled = stage.start - lastLabelled >= minGap;
            if (labelled) lastLabelled = stage.start;
            return { stage, labelled };
        });
};

const degreeDays = (value: number) => Math.round(value).toLocaleString('en-GB');

/** "Larvae mining leaves and fruit" -> "Larvae mining leaves and fruit"; "Pupae; next generation ..." -> "Pupae". */
const shortStage = (descriptor: string) => descriptor.split(/[;(]/)[0].trim();

/** "1–10 Apr 2026", "30 Apr – 8 May 2026", "28 Dec 2025 – 3 Jan 2026". */
const daySpan = (from: Dayjs, to: Dayjs) => {
    if (from.isSame(to, 'day')) return from.format('D MMM YYYY');
    if (from.isSame(to, 'month')) return `${from.format('D')}\u2013${to.format('D MMM YYYY')}`;
    if (from.isSame(to, 'year')) return `${from.format('D MMM')} \u2013 ${to.format('D MMM YYYY')}`;
    return `${from.format('D MMM YYYY')} \u2013 ${to.format('D MMM YYYY')}`;
};

/** Latest date the page accepts (two days ago), as before; now also checked when typed. */
const GDD_MAX_DATE = dayjs().subtract(2, 'days');

const GrowingDegreeDaysPage = () => {
    const { session } = useSession();

    const [fromDate, setFromDate] = useState<Dayjs | null>(dayjs().subtract(16, 'days'));
    const [toDate, setToDate] = useState<Dayjs | null>(dayjs().subtract(2, 'days'));
    const [dateIncomplete, setDateIncomplete] = useState<DateRangeIncomplete>({ from: false, to: false });
    const [selectedPest, setSelectedPest] = useState<string>('');

    const { fetchData, response, error, loading } = useFetch<GDDModel>(
        `proxy/pdm/api/v1/model/${selectedPest}/gdd/?formatting=JSON&parcel_id=${session?.farm_parcel?.['@id'].split(':')[3]}&from_date=${fromDate?.format('YYYY-MM-DD')}&to_date=${toDate?.format('YYYY-MM-DD')}`,
        {
            method: 'GET',
        },
    );

    // Always fresh: the same period asked again after a pest was edited must show the edit.
    const handleDisplayGDD = () => {
        fetchData({ noCache: true });
    };

    const theme = useTheme();

    // Each pest: the degree-days built up day by day, which stage each part of the period was, and where it is now.
    const developments = useMemo<PestDevelopment[]>(() => {
        if (!response || !Array.isArray(response.models)) return [];
        return response.models.map((model) => {
            const values = [...(model.gdd_values ?? [])].sort((a, b) => a.date.localeCompare(b.date));
            const total = values.length ? values[values.length - 1].accumulated_gdd : 0;
            const stages: StageRow[] = (model.gdd_points ?? []).map((point) => {
                const inStage = values.filter(
                    (v) => v.accumulated_gdd >= point.start && v.accumulated_gdd <= point.end,
                );
                return {
                    start: point.start,
                    end: point.end,
                    descriptor: point.descriptor,
                    from: inStage.length ? dayjs(inStage[0].date) : undefined,
                    to: inStage.length ? dayjs(inStage[inStage.length - 1].date) : undefined,
                    current: values.length > 0 && total >= point.start && total <= point.end,
                };
            });
            const lastEnd = stages.reduce((max, stage) => Math.max(max, stage.end), 0);
            return {
                name: model.name,
                description: model.description,
                source: model,
                base: model.base_gdd,
                points: values.map((v) => ({ date: dayjs(v.date).toDate(), value: v.accumulated_gdd })),
                stages,
                total,
                lastDate: values.length ? dayjs(values[values.length - 1].date) : undefined,
                current: stages.find((stage) => stage.current),
                beyond: stages.length > 0 && total > lastEnd,
            };
        });
    }, [response]);

    return (
        <>
            <ContentGuard condition={session?.farm_parcel}>
                <Box display={'flex'} flexDirection={'column'} gap={2}>
                    <GenericSelect<PestModel, PestsResponseModel>
                        endpoint="proxy/pdm/api/v1/disease/"
                        label="Pests"
                        transformResponse={(response) => response.diseases}
                        selectedValue={selectedPest}
                        setSelectedValue={setSelectedPest}
                        getOptionLabel={(item) => item.name}
                        getOptionValue={(item) => item.id}
                    ></GenericSelect>
                    <DateRangeSelect
                        fromDate={fromDate}
                        setFromDate={setFromDate}
                        toDate={toDate}
                        setToDate={setToDate}
                        onIncompleteChange={setDateIncomplete}
                        maxDate={GDD_MAX_DATE}
                        required
                        showErrors
                    ></DateRangeSelect>
                    <Box>
                        <Button
                            onClick={() => handleDisplayGDD()}
                            variant="contained"
                            disabled={
                                !session?.farm_parcel ||
                                !selectedPest ||
                                Boolean(
                                    dateRangeProblem(
                                        fromDate,
                                        toDate,
                                        { required: true, maxDate: GDD_MAX_DATE },
                                        dateIncomplete,
                                    ),
                                )
                            }
                        >
                            Show pest development
                        </Button>
                    </Box>
                    {loading && <Skeleton variant="rectangular" height={320} />}
                    {!loading && error && (
                        <LoadError what="the pest development" error={error} onRetry={handleDisplayGDD} />
                    )}
                    {!loading && !error && response && developments.length === 0 && (
                        <Typography color="text.secondary">
                            No development figures came back for this pest and period.
                        </Typography>
                    )}
                    {!loading &&
                        !error &&
                        developments.map((pest) => (
                            <Card key={pest.name}>
                                <CardContent>
                                    <Stack spacing={2}>
                                        <div>
                                            <Typography variant="h5" component="h2">
                                                {pest.name}
                                            </Typography>
                                            {pest.description && (
                                                <Typography variant="body2" color="text.secondary">
                                                    {pest.description}
                                                </Typography>
                                            )}
                                            <ModelSourceLine source={pest.source} />
                                        </div>
                                        {pest.lastDate && (
                                            <Typography>
                                                By {pest.lastDate.format('D MMMM YYYY')}:{' '}
                                                <strong>{degreeDays(pest.total)} degree-days</strong> above {pest.base}{' '}
                                                °C
                                                {pest.current ? (
                                                    <>
                                                        {' '}
                                                        · now:{' '}
                                                        <strong>
                                                            {shortStage(pest.current.descriptor).toLowerCase()}
                                                        </strong>
                                                    </>
                                                ) : null}
                                                {!pest.current && pest.beyond
                                                    ? ' · past the last stage listed for this pest'
                                                    : null}
                                                .
                                            </Typography>
                                        )}
                                        {pest.points.length > 1 && (
                                            <Box sx={{ width: '100%', minWidth: 0 }}>
                                                <LineChart
                                                    height={300}
                                                    margin={{ left: 8, right: 16, top: 16, bottom: 8 }}
                                                    grid={{ horizontal: true }}
                                                    hideLegend
                                                    xAxis={[
                                                        {
                                                            data: pest.points.map((p) => p.date),
                                                            scaleType: 'time',
                                                            domainLimit: 'strict',
                                                            valueFormatter: (value: Date, context) =>
                                                                context.location === 'tooltip'
                                                                    ? dayjs(value).format('ddd D MMMM YYYY')
                                                                    : dayjs(value).format('D MMM'),
                                                        },
                                                    ]}
                                                    yAxis={[
                                                        {
                                                            label: `Degree-days above ${pest.base} °C`,
                                                            min: 0,
                                                            width: 64,
                                                        },
                                                    ]}
                                                    series={[
                                                        {
                                                            data: pest.points.map((p) => p.value),
                                                            color: theme.palette.primary.main,
                                                            showMark: false,
                                                            area: true,
                                                            valueFormatter: (v: number | null) =>
                                                                v === null ? '' : `${degreeDays(v)} degree-days`,
                                                        },
                                                    ]}
                                                    sx={{ '& .MuiAreaElement-root': { fillOpacity: 0.12 } }}
                                                >
                                                    {labelledStages(pest).map(({ stage, labelled }) => (
                                                        <ChartsReferenceLine
                                                            key={stage.start}
                                                            y={stage.start}
                                                            label={labelled ? shortStage(stage.descriptor) : undefined}
                                                            labelAlign="start"
                                                            lineStyle={{
                                                                stroke: theme.palette.text.secondary,
                                                                strokeDasharray: '4 4',
                                                                strokeWidth: 1,
                                                            }}
                                                            labelStyle={{
                                                                fontSize: 11,
                                                                fill: theme.palette.text.secondary,
                                                            }}
                                                        />
                                                    ))}
                                                </LineChart>
                                            </Box>
                                        )}
                                        <Box sx={{ overflowX: 'auto' }}>
                                            <Table size="small">
                                                <TableHead>
                                                    <TableRow>
                                                        <TableCell>Degree-days</TableCell>
                                                        <TableCell>Dates</TableCell>
                                                        <TableCell>Stage</TableCell>
                                                    </TableRow>
                                                </TableHead>
                                                <TableBody>
                                                    {pest.stages.map((stage) => (
                                                        <TableRow
                                                            key={`${stage.start}-${stage.end}`}
                                                            sx={
                                                                stage.current
                                                                    ? {
                                                                          backgroundColor: alpha(
                                                                              theme.palette.primary.main,
                                                                              0.07,
                                                                          ),
                                                                      }
                                                                    : undefined
                                                            }
                                                        >
                                                            <TableCell sx={{ whiteSpace: 'nowrap', fontWeight: 600 }}>
                                                                {`${degreeDays(stage.start)}\u2013${degreeDays(stage.end)}`}
                                                            </TableCell>
                                                            <TableCell
                                                                sx={{
                                                                    whiteSpace: 'nowrap',
                                                                    color: stage.from
                                                                        ? 'text.primary'
                                                                        : 'text.secondary',
                                                                }}
                                                            >
                                                                {stage.from && stage.to
                                                                    ? daySpan(stage.from, stage.to)
                                                                    : `Not reached by ${pest.lastDate?.format('D MMM YYYY') ?? 'the end of the period'}`}
                                                            </TableCell>
                                                            <TableCell
                                                                sx={{ fontWeight: stage.current ? 600 : undefined }}
                                                            >
                                                                {stage.descriptor}
                                                                {stage.current ? ' (now)' : ''}
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </Box>
                                    </Stack>
                                </CardContent>
                            </Card>
                        ))}
                </Box>
            </ContentGuard>
        </>
    );
};

export default GrowingDegreeDaysPage;
