import DateRangeSelect from '@components/shared/DateRangeSelect/DateRangeSelect';
import { dateRangeProblem } from '@utils/dateRangeValidation';
import { DateRangeIncomplete } from '@components/shared/DateRangeSelect/DateRangeSelect.types';
// import GenericSelect from "@components/shared/GenericSelect/GenericSelect";
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { EToCalculation } from '@models/EToCalculation';
// import { Location, LocationResponse } from "@models/Location";
import { Box, Button, Card, CardContent, Typography, useTheme } from '@mui/material';
import dayjs, { Dayjs } from 'dayjs';
import { useEffect, useState } from 'react';

import { BarChart } from '@mui/x-charts';

import CalculateIcon from '@mui/icons-material/Calculate';
import { useSession } from '@contexts/SessionContext';
import GenericSelect from '@components/shared/GenericSelect/GenericSelect';
import { FarmCropModel } from '@models/FarmCrop';
import { capitalise } from '@utils/text';

const STAGES = [
    { value: 'KC_INIT', label: 'Initial' },
    { value: 'KC_MID', label: 'Mid-season' },
    { value: 'KC_END', label: 'Late season' },
];

/** Longest period the irrigation service looks weather up for at once (a leap year), both dates included. */
const MAX_PERIOD_DAYS = 366;

/** Why the period is too long for one calculation, or null. */
const periodProblem = (from: Dayjs | null, to: Dayjs | null): string | null => {
    if (!from?.isValid() || !to?.isValid()) return null;
    const days = to.startOf('day').diff(from.startOf('day'), 'day') + 1;
    return days > MAX_PERIOD_DAYS
        ? `The period is ${days} days long; choose at most ${MAX_PERIOD_DAYS} days (a year).`
        : null;
};

/** "Tomato (H 1015) · BBCH 99": the crop, its variety, its species when it differs, and its stage. */
const cropOptionLabel = (item: FarmCropModel): string => {
    const name = capitalise(item.name || item.cropSpecies?.name);
    const species = capitalise(item.cropSpecies?.name);
    const variety = (item.cropSpecies?.variety || '').trim();
    const title = species && species.toLowerCase() !== name.toLowerCase() ? `${name}, ${species}` : name;
    return [variety ? `${title} (${variety})` : title, item.growth_stage].filter(Boolean).join(' \u00b7 ');
};

const EToCalculatorPage = () => {
    const theme = useTheme();

    const { session } = useSession();

    // const [selectedLocation, setSelectedLocation] = useState<string>('');
    const [fromDate, setFromDate] = useState<Dayjs | null>(dayjs().subtract(14, 'days'));
    const [toDate, setToDate] = useState<Dayjs | null>(dayjs());
    const [dateIncomplete, setDateIncomplete] = useState<DateRangeIncomplete>({ from: false, to: false });
    const [calculations, setSetCalculations] = useState<EToCalculation | undefined>(undefined);
    const [selectedCropType, setSelectedCropType] = useState<string>('');
    const [selectedCropStage, setSelectedCropStage] = useState<string>('');

    // What the figures on screen were calculated for, fixed when Calculate is pressed.
    const [shownFor, setShownFor] = useState<{ crop: string; stage: string } | null>(null);

    const parcelId = session?.farm_parcel?.['@id'].split(':')[3];
    const { fetchData: fetchCrops, response: cropsResponse } = useFetch<FarmCropModel[]>(
        `proxy/farmcalendar/api/v1/FarmCrops/?format=json&parcel=${parcelId}`,
        { method: 'GET' },
    );
    useEffect(() => {
        if (parcelId) fetchCrops();
    }, [parcelId]);
    const crops = Array.isArray(cropsResponse) ? cropsResponse : [];
    const cropId = (item: FarmCropModel) => item['@id'].split(':').pop() ?? '';

    const [chartData, setChartData] = useState<{ x: Date; y: number }[] | undefined>(undefined);
    const labelStep = Math.max(1, Math.ceil((chartData?.length ?? 0) / 12));

    const { fetchData, response, error, loading } = useFetch<EToCalculation>(
        `proxy/irrigation/api/v1/eto/calculate-gk/?parcel_id=${session?.farm_parcel?.['@id'].split(':')[3]}&from_date=${fromDate?.format('YYYY-MM-DD')}&to_date=${toDate?.format('YYYY-MM-DD')}&formatting=JSON${selectedCropType && '&crop=' + selectedCropType}${selectedCropStage && '&stage=' + selectedCropStage}`,
        // `proxy/irrigation/api/v1/eto/get-calculations/${selectedLocation}/from/${fromDate?.format('YYYY-MM-DD')}/to/${toDate?.format('YYYY-MM-DD')}/?response_format=JSON-LD/`,
        {
            method: 'GET',
        },
    );

    const { showSnackbar } = useSnackbar();

    // Weather is only known up to today, as the irrigation service also checks.
    const dateProblem = dateRangeProblem(fromDate, toDate, { required: true, disableFuture: true }, dateIncomplete);
    const tooLong = periodProblem(fromDate, toDate);

    const handleSubmit = () => {
        const crop = crops.find((c) => cropId(c) === selectedCropType);
        const stage = STAGES.find((st) => st.value === selectedCropStage);
        setShownFor(
            selectedCropType && selectedCropStage
                ? { crop: crop?.name ?? 'the chosen crop', stage: (stage?.label ?? selectedCropStage).toLowerCase() }
                : null,
        );
        fetchData();
    };

    useEffect(() => {
        if (response) {
            setSetCalculations(response);
        }
    }, [response]);

    useEffect(() => {
        if (error) {
            showSnackbar('error', `Couldn't calculate. ${error.message}`);
        }
    }, [error]);

    useEffect(() => {
        if (!calculations) return;
        if (Array.isArray(calculations.calculations) && calculations.calculations.length > 0) {
            setChartData(
                calculations.calculations.map((calc) => ({
                    x: new Date(calc.date),
                    y: calc.value,
                })),
            );
        } else {
            setChartData(undefined);
        }
    }, [calculations]);

    return (
        <>
            <Card variant="outlined">
                <CardContent>
                    <Box display={'flex'} flexDirection={'column'} gap={2}>
                        <Typography variant="body1">
                            With no crop chosen, this shows the reference evapotranspiration (ETo): the water a
                            standard, well-watered grass surface would lose each day, worked out from the weather at the
                            parcel. To see a crop's own water use, choose one of the parcel's crops and its growth
                            stage; the irrigation service then multiplies ETo by that crop's coefficient for the stage,
                            as stored in the crop's details.
                        </Typography>
                        <GenericSelect<FarmCropModel, FarmCropModel[]>
                            endpoint=""
                            data={crops}
                            label="Crop (optional)"
                            helperText={
                                Array.isArray(cropsResponse) && crops.length === 0
                                    ? "No crops are recorded for this parcel. Add one under My farm › Crops to see a crop's own water use."
                                    : undefined
                            }
                            selectedValue={selectedCropType}
                            setSelectedValue={setSelectedCropType}
                            getOptionLabel={cropOptionLabel}
                            getOptionValue={cropId}
                        />
                        <GenericSelect<{ value: string; label: string }, { value: string; label: string }[]>
                            endpoint=""
                            data={STAGES}
                            keepOrder
                            label="Growth stage (optional)"
                            selectedValue={selectedCropStage}
                            setSelectedValue={setSelectedCropStage}
                            getOptionLabel={(item) => item.label}
                            getOptionValue={(item) => item.value}
                        />
                        <DateRangeSelect
                            fromDate={fromDate}
                            setFromDate={setFromDate}
                            toDate={toDate}
                            setToDate={setToDate}
                            onIncompleteChange={setDateIncomplete}
                            required
                            disableFuture
                            showErrors
                        ></DateRangeSelect>
                        {tooLong && (
                            <Typography variant="body2" color="error" role="alert">
                                {tooLong}
                            </Typography>
                        )}
                        <Button
                            startIcon={<CalculateIcon />}
                            loading={loading}
                            loadingPosition="start"
                            onClick={handleSubmit}
                            // disabled={!selectedLocation || !fromDate || !toDate}
                            // Without a parcel the request went out as parcel_id=undefined.
                            disabled={
                                !session?.farm_parcel ||
                                Boolean(dateProblem) ||
                                Boolean(tooLong) ||
                                Boolean(selectedCropType && !selectedCropStage) ||
                                Boolean(selectedCropStage && !selectedCropType)
                            }
                            variant="contained"
                        >
                            Calculate
                        </Button>
                        {!session?.farm_parcel && (
                            <Typography variant="body2" color="text.secondary">
                                Select a parcel above to calculate.
                            </Typography>
                        )}
                        {session?.farm_parcel && Boolean(selectedCropType) !== Boolean(selectedCropStage) && (
                            <Typography variant="body2" color="text.secondary">
                                Choose both a crop and a growth stage, or neither.
                            </Typography>
                        )}
                        <Box>
                            {calculations && !chartData && !loading && (
                                <Typography color="text.secondary">
                                    No figures came back for these dates. Try another period.
                                </Typography>
                            )}
                            {chartData &&
                                Array.isArray(chartData) &&
                                chartData.length > 0 &&
                                (() => {
                                    const values = chartData.map((d) => Number(d.y)).filter((v) => Number.isFinite(v));
                                    const total = values.reduce((sum, v) => sum + v, 0);
                                    const peak = chartData.reduce(
                                        (best, d) => (Number(d.y) > Number(best.y) ? d : best),
                                        chartData[0],
                                    );
                                    return (
                                        <Typography sx={{ mb: 1 }}>
                                            {shownFor ? (
                                                <>
                                                    Water use of <strong>{shownFor.crop}</strong> at the{' '}
                                                    {shownFor.stage} stage:{' '}
                                                </>
                                            ) : (
                                                <>Reference evapotranspiration (ETo), no crop chosen: </>
                                            )}
                                            <strong>{total.toFixed(1)} mm</strong> over {values.length} days · average{' '}
                                            {(total / Math.max(1, values.length)).toFixed(1)} mm per day · highest{' '}
                                            {Number(peak.y).toFixed(1)} mm on {dayjs(peak.x).format('D MMM')}
                                        </Typography>
                                    );
                                })()}
                            {chartData && Array.isArray(chartData) && (
                                // Bars, because each figure is one day's total (like rainfall), not a reading
                                // that changes smoothly between days.
                                <BarChart
                                    xAxis={[
                                        {
                                            dataKey: 'x',
                                            scaleType: 'band',
                                            categoryGapRatio: 0.5,
                                            valueFormatter: (value, context) =>
                                                context.location === 'tooltip'
                                                    ? dayjs(value).format('dddd D MMMM YYYY')
                                                    : dayjs(value).format('D MMM'),
                                            // An even rhythm of dates (every day, every other day, ...), never more than about 12.
                                            tickLabelInterval: (_value: unknown, index: number) =>
                                                index % labelStep === 0,
                                        },
                                    ]}
                                    yAxis={[
                                        {
                                            label: shownFor ? 'Crop water use (mm per day)' : 'ETo (mm per day)',
                                            width: 56,
                                            min: 0,
                                        },
                                    ]}
                                    series={[
                                        {
                                            dataKey: 'y',
                                            label: shownFor ? 'Crop water use' : 'ETo',
                                            color: theme.palette.primary.main,
                                            valueFormatter: (v: number | null) =>
                                                v === null ? 'no figure' : `${v.toFixed(1)} mm`,
                                        },
                                    ]}
                                    dataset={chartData}
                                    borderRadius={4}
                                    margin={{ right: 24 }}
                                    grid={{ horizontal: true }}
                                    height={280}
                                    hideLegend={true}
                                />
                            )}
                        </Box>
                    </Box>
                </CardContent>
            </Card>
        </>
    );
};

export default EToCalculatorPage;
