import ContentGuard from '@components/shared/ContentGuard/ContentGuard';
import GenericDialog from '@components/shared/GenericDialog/GenericDialog';
import StyledFullCalendar from '@components/shared/styled/StyledFullCalendar/StyledFullCalendar';
import { useSession } from '@contexts/SessionContext';
import { EventClickArg, EventInput } from '@fullcalendar/core/index.js';
import useDialog from '@hooks/useDialog';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { Alert, Box, Button, Card, CardContent, Typography } from '@mui/material';
import { dateRangeProblem } from '@utils/dateRangeValidation';
import { DateRangeIncomplete } from '@components/shared/DateRangeSelect/DateRangeSelect.types';
import {
    countRecords,
    describeDays,
    describePeriod,
    FIELD_NOTEBOOK_SECTIONS,
    selectedDays,
    TO_DATE_NOTE,
} from '@utils/reportPrecheck';
import { failureMessage } from '@utils/formValidation';
import { downloadJson, irrigationRecords, jsonFileName } from '@utils/exportRecords';
import ReportFormatSelect, { ReportFormat } from '@components/shared/ReportFormat/ReportFormat';

import { useEffect, useMemo, useState } from 'react';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import { Dayjs } from 'dayjs';
import { IrrigationOperationModel } from '@models/IrrigationOperation';
import DateRangeSelect from '@components/shared/DateRangeSelect/DateRangeSelect';

interface ReportHelper {
    reportType: string;
    irrigationOperationID?: string;
    fromDate?: string;
    toDate?: string;
}

const DATE_RULES = { required: true, disableFuture: true };

const REPORT_NOT_READY = 'The report is taking longer than expected. Please try again in a minute.';

const IrrigationOperationsReportPage = () => {
    const { session } = useSession();
    const [showErrors, setShowErrors] = useState<boolean>(false);
    const [checking, setChecking] = useState<boolean>(false);
    // Why no report was made, e.g. no irrigations in the period.
    const [notice, setNotice] = useState<string | null>(null);

    const [reportHelper, setReportHelper] = useState<ReportHelper>({ reportType: '', irrigationOperationID: '' });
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

    const { fetchData: fetchDataIrrigationActivities, response: responseIrrigationActivities } = useFetch<
        IrrigationOperationModel[]
    >(
        `proxy/farmcalendar/api/v1/IrrigationOperations/?format=json&parcel=${session?.farm_parcel?.['@id'].split(':')[3]}`,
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
            `${reportHelper.irrigationOperationID ? '&irrigation_id=' + reportHelper.irrigationOperationID : ''}` +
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
                setTries(tries + 1);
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
                    showSnackbar('error', REPORT_NOT_READY);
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
            // The reporting service says why, e.g. the irrigation was deleted or the dates are the wrong way round.
            showSnackbar('error', failureMessage("Couldn't make the report.", errorGenerate ?? errorReport));
        }
    }, [errorGenerate, errorReport]);

    useEffect(() => {
        if (session?.farm_parcel) {
            fetchDataIrrigationActivities();
        }
    }, [session?.farm_parcel, dateRange]);

    const calendarEvents = useMemo(() => {
        if (!Array.isArray(responseIrrigationActivities)) {
            return [];
        }
        return responseIrrigationActivities.map(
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
    }, [responseIrrigationActivities]);

    /** The records themselves, as Farm Calendar gives them: no PDF, nothing asked of the reporting service. */
    const downloadRecords = async (operationId?: string) => {
        const token = session?.user?.token;
        const parcel = session?.farm_parcel;
        if (!token || !parcel) return;
        setLoadingReport(true);
        try {
            const kind = operationId ? 'irrigation' : 'irrigations';
            downloadJson(
                await irrigationRecords(token, parcel, fromDate, toDate, operationId),
                jsonFileName(kind, parcel, operationId ? null : fromDate, operationId ? null : toDate),
            );
            showSnackbar('success', 'Records downloaded as JSON.');
        } catch (e) {
            showSnackbar('error', e instanceof Error ? e.message : "Couldn't download the records.");
        } finally {
            setLoadingReport(false);
        }
    };

    const handleGenerateReport = async (reportHelper: ReportHelper) => {
        setNotice(null);
        // A report for one chosen irrigation needs no further checks.
        if (!reportHelper.irrigationOperationID) {
            setShowErrors(true);
            if (dateRangeProblem(fromDate, toDate, DATE_RULES, dateIncomplete)) return;
            const token = session?.user?.token;
            const parcelId = session?.farm_parcel?.['@id'].split(':')[3];
            if (token && parcelId) {
                setChecking(true);
                const count = await countRecords(token, FIELD_NOTEBOOK_SECTIONS.irrigation, parcelId, fromDate, toDate);
                setChecking(false);
                if (count === 0) {
                    setNotice(
                        `Nothing to report: no irrigations are recorded for this parcel ${describePeriod(fromDate, toDate)}, so no report was made.`,
                    );
                    return;
                }
            }
        }
        if (format === 'json') {
            await downloadRecords(reportHelper.irrigationOperationID);
            return;
        }
        setReportHelper(reportHelper);
    };

    const handleCloseDialog = () => {
        dialogProps.onClose();
        setNotice(null);
        setActiveEventInfo(null);
    };

    // A report for a date range (not for one clicked irrigation) needs a usable range.
    const rangeProblem = activeEventInfo ? null : dateRangeProblem(fromDate, toDate, DATE_RULES, dateIncomplete);

    return (
        <>
            <ContentGuard condition={session?.farm_parcel}>
                <Box display={'flex'} flexDirection={'column'} gap={2}>
                    <Card variant="outlined">
                        <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <Typography variant="body1">
                                Choose a date range and press the button, select days in the calendar, or click one
                                irrigation for its own report.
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
                                helperText={TO_DATE_NOTE}
                            ></DateRangeSelect>
                            <ReportFormatSelect value={format} onChange={setFormat} />
                            {notice && !dialogProps.open && <Alert severity="info">{notice}</Alert>}
                            <Button
                                loading={loadingReport || checking}
                                loadingPosition="start"
                                onClick={() =>
                                    handleGenerateReport({
                                        reportType: 'irrigation-report',
                                        irrigationOperationID: activeEventInfo?.event.id.split(':')[3],
                                        fromDate: fromDate?.format('YYYY-MM-DD'),
                                        toDate: toDate?.format('YYYY-MM-DD'),
                                    })
                                }
                                variant="contained"
                            >
                                {checking
                                    ? 'Checking records…'
                                    : format === 'json'
                                      ? 'Download records (JSON)'
                                      : 'Generate report'}
                            </Button>
                        </CardContent>
                    </Card>
                    <StyledFullCalendar
                        events={calendarEvents}
                        eventClick={(info) => {
                            setActiveEventInfo(info);
                            setFromDate(null);
                            setToDate(null);
                            showDialog({
                                title: `Report actions for ${info.event.title}`,
                                variant: 'empty',
                                children: <></>,
                            });
                        }}
                        onDateRangeChange={setDateRange}
                        selectable={true}
                        select={(info) => {
                            // The selection's end is the midnight after the last chosen day.
                            const { from, to } = selectedDays(info.start, info.end);
                            setActiveEventInfo(null);
                            setNotice(null);
                            setFromDate(from);
                            setToDate(to);
                            showDialog({
                                title: `Generate irrigation report for selected date range`,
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
                        {/* Problems with the selected days are shown here, not only on the page behind the dialog. */}
                        {rangeProblem && <Alert severity="error">{rangeProblem}</Alert>}
                        {notice && <Alert severity="info">{notice}</Alert>}
                        <ReportFormatSelect value={format} onChange={setFormat} />
                        <Button
                            variant="contained"
                            startIcon={<InsertDriveFileIcon />}
                            onClick={() =>
                                handleGenerateReport({
                                    reportType: 'irrigation-report',
                                    irrigationOperationID: activeEventInfo?.event.id.split(':')[3],
                                    fromDate: fromDate?.format('YYYY-MM-DD'),
                                    toDate: toDate?.format('YYYY-MM-DD'),
                                })
                            }
                            loading={loadingReport || checking}
                            disabled={Boolean(rangeProblem)}
                        >
                            {checking
                                ? 'Checking records…'
                                : format === 'json'
                                  ? 'Download records (JSON)'
                                  : 'Generate report'}
                        </Button>
                    </Box>
                </>
            </GenericDialog>
        </>
    );
};

export default IrrigationOperationsReportPage;
