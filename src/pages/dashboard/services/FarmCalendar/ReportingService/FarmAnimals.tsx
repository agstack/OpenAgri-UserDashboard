import ContentGuard from '@components/shared/ContentGuard/ContentGuard';
import GenericDialog from '@components/shared/GenericDialog/GenericDialog';
import { useSession } from '@contexts/SessionContext';
import useDialog from '@hooks/useDialog';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { Alert, Box, Button, Card, CardContent, Typography } from '@mui/material';
import { dateRangeProblem } from '@utils/dateRangeValidation';
import { failureMessage } from '@utils/formValidation';
import { animalRecords, downloadJson, jsonFileName } from '@utils/exportRecords';
import ReportFormatSelect, { ReportFormat } from '@components/shared/ReportFormat/ReportFormat';
import { describeDays, TO_DATE_NOTE } from '@utils/reportPrecheck';
import { DateRangeIncomplete } from '@components/shared/DateRangeSelect/DateRangeSelect.types';
import { useEffect, useState } from 'react';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import dayjs, { Dayjs } from 'dayjs';
import { HeadCell } from '@components/shared/GenericSortableTable/GenericSortableTable.types';
import { FarmAnimalModel } from '@models/FarmAnimalModel';
import GenericSortableTable from '@components/shared/GenericSortableTable/GenericSortableTable';
import DateRangeSelect from '@components/shared/DateRangeSelect/DateRangeSelect';

interface ReportHelper {
    reportType: string;
    animalID?: string;
    fromDate?: string;
    toDate?: string;
}

/** A date as "28 Jul 2022", or a dash when there is none. */
const dayOf = (value?: string | null) => (value && dayjs(value).isValid() ? dayjs(value).format('D MMM YYYY') : '—');

const FarmAnimalsReportPage = () => {
    const [animals, setAnimals] = useState<AnimalRow[]>([]);

    const { session } = useSession();

    const [reportHelper, setReportHelper] = useState<ReportHelper>({ reportType: '', animalID: '' });
    const [loadingReport, setLoadingReport] = useState<boolean>(false);
    const [reportUUID, setReportUUID] = useState<string>('');

    const [fromDate, setFromDate] = useState<Dayjs | null>(null);
    const [toDate, setToDate] = useState<Dayjs | null>(null);
    const [dateIncomplete, setDateIncomplete] = useState<DateRangeIncomplete>({ from: false, to: false });

    const [tries, setTries] = useState<number>(0);

    const [activeAnimal, setActiveAnimal] = useState<AnimalRow | null>(null);
    const [format, setFormat] = useState<ReportFormat>('pdf');

    const parcelId = session?.farm_parcel?.['@id'].split(':')[3];

    const { fetchData: fetchDataFarmAnimals, response: responseFarmAnimals } = useFetch<FarmAnimalModel[]>(
        `proxy/farmcalendar/api/v1/FarmAnimals/?format=json&parcel=${parcelId}`,
        {
            method: 'GET',
        },
    );

    // The parcel goes with the request that makes the report, so only this parcel's animals are in it.
    const {
        fetchData: fetchDataGenerate,
        response: responseGenerate,
        error: errorGenerate,
    } = useFetch<{ uuid: string }>(
        `proxy/reporting/api/v1/openagri-report/${reportHelper.reportType}/?` +
            [
                parcelId && `parcel_id=${parcelId}`,
                reportHelper.animalID && `farm_animal_id=${reportHelper.animalID}`,
                reportHelper.fromDate && `from_date=${reportHelper.fromDate}`,
                reportHelper.toDate && `to_date=${reportHelper.toDate}`,
            ]
                .filter(Boolean)
                .join('&'),
        {
            method: 'POST',
        },
    );

    const {
        fetchData: fetchDataReport,
        response: responseReport,
        error: errorReport,
    } = useFetch<unknown>(`proxy/reporting/api/v1/openagri-report/${reportUUID}/`, {
        method: 'GET',
        responseType: 'blob',
    });

    const { showSnackbar } = useSnackbar();

    const { dialogProps, showDialog } = useDialog();

    /** Calls */
    useEffect(() => {
        if (reportHelper.reportType) {
            fetchDataGenerate();
        }
    }, [reportHelper]);

    useEffect(() => {
        if (reportUUID) {
            setLoadingReport(true);
            setTimeout(() => {
                fetchDataReport();
            }, 1000);
        }
    }, [reportUUID]);

    /** Reacting to the responses */
    useEffect(() => {
        if (responseGenerate) {
            setReportUUID(responseGenerate.uuid);
        }
    }, [responseGenerate]);

    useEffect(() => {
        if (responseReport) {
            if (responseReport instanceof Blob) {
                setLoadingReport(false);
                setTries(0);

                const url = URL.createObjectURL(responseReport);

                const a = document.createElement('a');
                a.href = url;
                a.download = `report-${reportUUID}.pdf`;

                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);

                URL.revokeObjectURL(url);
            } else {
                setTries(tries + 1);
                if (tries > 3) {
                    setLoadingReport(false);
                    setTries(0);
                    showSnackbar('error', 'The report is taking longer than expected. Please try again in a minute.');
                } else {
                    setTimeout(() => {
                        fetchDataReport();
                    }, 5000);
                }
            }
        }
    }, [responseReport]);

    useEffect(() => {
        if (responseFarmAnimals) {
            const formattedAnimals = responseFarmAnimals.map((a) => {
                return {
                    id: a['@id'],
                    name: a.name || '—',
                    // The list is already filtered to the selected parcel, so show its name.
                    parcel: session?.farm_parcel?.identifier ?? a.hasAgriParcel?.['@id'] ?? '—',
                    nationalID: a.nationalID,
                    species: a.species,
                    breed: a.breed,
                    animalGroup: a.isMemberOfAnimalGroup?.hasName ?? '—',
                    born: dayOf(a.birthdate),
                    // Farm Calendar versions from December 2026 keep when the animal came and left.
                    arrived: dayOf(a.entryDate),
                    left: dayOf(a.leavingDate),
                };
            });
            setAnimals(formattedAnimals);
        }
    }, [responseFarmAnimals]);

    useEffect(() => {
        if (session?.farm_parcel) {
            fetchDataFarmAnimals();
        }
    }, [session?.farm_parcel]);

    /** Reacting to the errors */
    useEffect(() => {
        if (errorGenerate || errorReport) {
            setLoadingReport(false);
            setTries(0);
            // The reporting service says why, e.g. the animal was deleted or is on another parcel.
            showSnackbar('error', failureMessage("Couldn't make the report.", errorGenerate ?? errorReport));
        }
    }, [errorGenerate, errorReport]);

    const [showErrors, setShowErrors] = useState<boolean>(false);
    const noAnimals = Array.isArray(responseFarmAnimals) && responseFarmAnimals.length === 0;

    /** The records themselves, as Farm Calendar gives them: no PDF, nothing asked of the reporting service. */
    const downloadRecords = async (animalId?: string) => {
        const token = session?.user?.token;
        const parcel = session?.farm_parcel;
        if (!token || !parcel) return;
        setLoadingReport(true);
        try {
            downloadJson(
                await animalRecords(token, parcel, fromDate, toDate, animalId),
                jsonFileName(animalId ? 'animal' : 'animals', parcel, fromDate, toDate),
            );
            showSnackbar('success', 'Records downloaded as JSON.');
        } catch (e) {
            showSnackbar('error', e instanceof Error ? e.message : "Couldn't download the records.");
        } finally {
            setLoadingReport(false);
        }
    };

    const handleGenerateReport = (reportHelper: ReportHelper) => {
        if (format === 'json') {
            void downloadRecords(reportHelper.animalID);
            return;
        }
        setReportHelper(reportHelper);
    };

    const handleCloseDialog = () => {
        dialogProps.onClose();
        setFromDate(null);
        setToDate(null);
        setActiveAnimal(null);
    };

    interface AnimalRow {
        id: string;
        name: string;
        parcel: string;
        nationalID: string;
        species: string;
        breed: string;
        animalGroup: string;
        born: string;
        arrived: string;
        left: string;
    }

    const parcelHeadCells: readonly HeadCell<AnimalRow>[] = [
        { id: 'name', numeric: false, label: 'Name' },
        { id: 'nationalID', numeric: false, label: 'National ID' },
        { id: 'species', numeric: false, label: 'Species' },
        { id: 'breed', numeric: false, label: 'Breed' },
        { id: 'animalGroup', numeric: false, label: 'Animal group' },
        { id: 'born', numeric: false, label: 'Born' },
        { id: 'arrived', numeric: false, label: 'Came' },
        { id: 'left', numeric: false, label: 'Left' },
        { id: 'parcel', numeric: false, label: 'Parcel' },
    ];

    return (
        <>
            <ContentGuard condition={session?.farm_parcel}>
                <Box display={'flex'} flexDirection={'column'} gap={2}>
                    <Card variant="outlined">
                        <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <Typography variant="body1">
                                Choose a date range for a report on all of this parcel's animals, or click an animal in
                                the table for its own report.
                            </Typography>
                            <DateRangeSelect
                                fromDate={fromDate}
                                setFromDate={setFromDate}
                                toDate={toDate}
                                setToDate={setToDate}
                                onIncompleteChange={setDateIncomplete}
                                required
                                disableFuture
                                showErrors={showErrors}
                                helperText={`The report lists the animals' activities in this period. ${TO_DATE_NOTE}`}
                            ></DateRangeSelect>
                            {noAnimals && showErrors && (
                                <Alert severity="info">
                                    Nothing to report: no animals are recorded for this parcel.
                                </Alert>
                            )}
                            <Button
                                loading={loadingReport}
                                loadingPosition="start"
                                onClick={() => {
                                    setShowErrors(true);
                                    if (
                                        dateRangeProblem(
                                            fromDate,
                                            toDate,
                                            { required: true, disableFuture: true },
                                            dateIncomplete,
                                        ) ||
                                        noAnimals
                                    )
                                        return;
                                    setActiveAnimal(null);
                                    showDialog({
                                        title: `Generate animal report for selected date range`,
                                        variant: 'empty',
                                        children: <></>,
                                    });
                                }}
                                variant="contained"
                            >
                                Generate report
                            </Button>
                        </CardContent>
                    </Card>
                    <GenericSortableTable
                        data={animals}
                        headCells={parcelHeadCells}
                        initialOrderBy="name"
                        onRowClick={(animal: AnimalRow) => {
                            setActiveAnimal(animal);
                            setFromDate(null);
                            setToDate(null);
                            showDialog({
                                title: `Report for ${animal.name !== '—' ? animal.name : animal.species}`,
                                variant: 'empty',
                                children: <></>,
                            });
                        }}
                    />
                </Box>
            </ContentGuard>
            <GenericDialog {...dialogProps} onClose={handleCloseDialog}>
                <>
                    <Box display={'flex'} flexDirection={'column'} gap={2}>
                        {fromDate && toDate && (
                            <Typography variant="body1">{describeDays(fromDate, toDate)}</Typography>
                        )}
                        <ReportFormatSelect value={format} onChange={setFormat} />
                        <Button
                            variant="contained"
                            startIcon={<InsertDriveFileIcon />}
                            onClick={() =>
                                handleGenerateReport({
                                    reportType: 'animal-report',
                                    animalID: activeAnimal?.id.split(':')[3],
                                    fromDate: fromDate?.format('YYYY-MM-DD'),
                                    toDate: toDate?.format('YYYY-MM-DD'),
                                })
                            }
                            loading={loadingReport}
                        >
                            {format === 'json' ? 'Download records (JSON)' : 'Generate report'}
                        </Button>
                    </Box>
                </>
            </GenericDialog>
        </>
    );
};

export default FarmAnimalsReportPage;
