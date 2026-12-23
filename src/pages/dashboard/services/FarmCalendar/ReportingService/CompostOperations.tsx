import ContentGuard from '@components/shared/ContentGuard/ContentGuard';
import GenericDialog from '@components/shared/GenericDialog/GenericDialog';
import StyledFullCalendar from '@components/shared/styled/StyledFullCalendar/StyledFullCalendar';
import { useSession } from '@contexts/SessionContext';
import { EventClickArg, EventInput } from '@fullcalendar/core/index.js';
import useDialog from '@hooks/useDialog';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { CompostOperationModel } from '@models/CompostOperation';
import { Alert, Box, Button, Typography } from '@mui/material';
import { dateRangeProblem } from '@utils/dateRangeValidation';
import { failureMessage } from '@utils/formValidation';
import { compostRecords, downloadJson, jsonFileName } from '@utils/exportRecords';
import ReportFormatSelect, { ReportFormat } from '@components/shared/ReportFormat/ReportFormat';
import { eventDays, TO_DATE_NOTE } from '@utils/reportPrecheck';
import { DateRangeIncomplete } from '@components/shared/DateRangeSelect/DateRangeSelect.types';
import { useEffect, useMemo, useState } from 'react';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import DateRangeSelect from '@components/shared/DateRangeSelect/DateRangeSelect';
import { Dayjs } from 'dayjs';

interface ReportHelper {
    reportType: string;
    compostOperationID: string;
    fromDate?: string;
    toDate?: string;
}

const CompostOperationsReportPage = () => {
    const { session } = useSession();

    const [reportHelper, setReportHelper] = useState<ReportHelper>({ reportType: '', compostOperationID: '' });
    const [loadingReport, setLoadingReport] = useState<boolean>(false);
    const [reportUUID, setReportUUID] = useState<string>('');
    const [dateRange, setDateRange] = useState<{ start: string | null; end: string | null }>({
        start: null,
        end: null,
    });

    const [tries, setTries] = useState<number>(0);

    const [fromDate, setFromDate] = useState<Dayjs | null>(null);
    const [toDate, setToDate] = useState<Dayjs | null>(null);
    const [dateIncomplete, setDateIncomplete] = useState<DateRangeIncomplete>({ from: false, to: false });

    const [activeEventInfo, setActiveEventInfo] = useState<EventClickArg | null>(null);
    const [format, setFormat] = useState<ReportFormat>('pdf');

    const { fetchData: fetchDataCompostActivities, response: responseCompostActivities } = useFetch<
        CompostOperationModel[]
    >(
        `proxy/farmcalendar/api/v1/CompostOperations/?format=json&parcel=${session?.farm_parcel?.['@id'].split(':')[3]}`,
        {
            method: 'GET',
        },
    );

    const {
        fetchData: fetchDataGenerate,
        response: responseGenerate,
        error: errorGenerate,
    } = useFetch<{ uuid: string }>(
        `proxy/reporting/api/v1/openagri-report/${reportHelper.reportType}/?parcel_id=${session?.farm_parcel?.['@id'].split(':')[3]}` +
            `&operation_id=${reportHelper.compostOperationID}` +
            `${reportHelper.fromDate ? '&from_date=' + reportHelper.fromDate : ''}` +
            `${reportHelper.toDate ? '&to_date=' + reportHelper.toDate : ''}`,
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

    /** Reacting to the errors */
    useEffect(() => {
        if (errorGenerate || errorReport) {
            setLoadingReport(false);
            setTries(0);
            // The reporting service says why, e.g. the operation was deleted.
            showSnackbar('error', failureMessage("Couldn't make the report.", errorGenerate ?? errorReport));
        }
    }, [errorGenerate, errorReport]);

    useEffect(() => {
        if (session?.farm_parcel) {
            fetchDataCompostActivities();
        }
    }, [session?.farm_parcel, dateRange]);

    const calendarEvents = useMemo(() => {
        if (!Array.isArray(responseCompostActivities)) {
            return [];
        }
        return responseCompostActivities.map(
            (event): EventInput => ({
                id: event['@id'],
                title: event.title,
                start: event.hasStartDatetime,
                end: event.hasEndDatetime,
                extendedProps: {
                    details: event.details,
                    activityType: event.activityType,
                },
            }),
        );
    }, [responseCompostActivities]);

    /** The records themselves, as Farm Calendar gives them: no PDF, nothing asked of the reporting service. */
    const downloadRecords = async (operationId: string) => {
        const token = session?.user?.token;
        const parcel = session?.farm_parcel;
        if (!token || !parcel) return;
        setLoadingReport(true);
        try {
            downloadJson(
                await compostRecords(token, parcel, operationId, fromDate, toDate),
                jsonFileName('compost', parcel, fromDate, toDate),
            );
            showSnackbar('success', 'Records downloaded as JSON.');
        } catch (e) {
            showSnackbar('error', e instanceof Error ? e.message : "Couldn't download the records.");
        } finally {
            setLoadingReport(false);
        }
    };

    const handleGenerateReport = (reportHelper: ReportHelper) => {
        // The dates only narrow the operation's observations and materials; they are optional but must make sense.
        if (dateRangeProblem(fromDate, toDate, {}, dateIncomplete)) return;
        if (format === 'json') {
            void downloadRecords(reportHelper.compostOperationID);
            return;
        }
        setReportHelper(reportHelper);
    };

    const handleCloseDialog = () => {
        dialogProps.onClose();
        setFromDate(null);
        setToDate(null);
        setActiveEventInfo(null);
    };

    return (
        <>
            <ContentGuard condition={session?.farm_parcel}>
                <Box display={'flex'} flexDirection={'column'} gap={2}>
                    <Typography>Click a compost operation in the calendar to make its report.</Typography>
                    {Array.isArray(responseCompostActivities) && responseCompostActivities.length === 0 && (
                        <Alert severity="info">
                            No compost operations are recorded for this parcel, so there is nothing to report yet.
                        </Alert>
                    )}
                    <StyledFullCalendar
                        events={calendarEvents}
                        eventClick={(info) => {
                            // An operation without an end (still running) leaves To empty: everything since it started.
                            const { from, to } = eventDays(info.event);
                            setActiveEventInfo(info);
                            setFromDate(from);
                            setToDate(to);
                            showDialog({
                                title: `Report actions for ${info.event.title}`,
                                variant: 'empty',
                                children: <></>,
                            });
                        }}
                        onDateRangeChange={setDateRange}
                    />
                </Box>
            </ContentGuard>

            <GenericDialog {...dialogProps} onClose={handleCloseDialog}>
                {activeEventInfo && (
                    <>
                        <Box display={'flex'} flexDirection={'column'} gap={2}>
                            <Typography variant="body1">
                                Optionally narrow the observations and materials in the report to these dates.
                            </Typography>
                            <DateRangeSelect
                                fromDate={fromDate}
                                setFromDate={setFromDate}
                                toDate={toDate}
                                setToDate={setToDate}
                                onIncompleteChange={setDateIncomplete}
                                helperText={`Leave To empty to include everything since From. ${TO_DATE_NOTE}`}
                            ></DateRangeSelect>
                            <ReportFormatSelect value={format} onChange={setFormat} />
                            <Button
                                variant="contained"
                                startIcon={<InsertDriveFileIcon />}
                                onClick={() =>
                                    handleGenerateReport({
                                        reportType: 'compost-report',
                                        compostOperationID: activeEventInfo.event.id.split(':')[3],
                                        fromDate: fromDate?.format('YYYY-MM-DD'),
                                        toDate: toDate?.format('YYYY-MM-DD'),
                                    })
                                }
                                disabled={Boolean(dateRangeProblem(fromDate, toDate, {}, dateIncomplete))}
                                loading={loadingReport}
                            >
                                {format === 'json' ? 'Download records (JSON)' : 'Generate report'}
                            </Button>
                        </Box>
                    </>
                )}
            </GenericDialog>
        </>
    );
};

export default CompostOperationsReportPage;
