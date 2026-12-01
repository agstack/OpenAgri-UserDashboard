import ContentGuard from "@components/shared/ContentGuard/ContentGuard";
import GenericDialog from "@components/shared/GenericDialog/GenericDialog";
import GenericSnackbar from "@components/shared/GenericSnackbar/GenericSnackbar";
import StyledFullCalendar from "@components/shared/styled/StyledFullCalendar/StyledFullCalendar";
import { useSession } from "@contexts/SessionContext";
import { EventClickArg, EventInput } from "@fullcalendar/core/index.js";
import useDialog from "@hooks/useDialog";
import useFetch from "@hooks/useFetch";
import useSnackbar from "@hooks/useSnackbar";
import { Alert, Box, Button, Card, CardContent, Typography } from "@mui/material";
import { dateRangeProblem } from "@components/shared/DateRangeSelect/dateRangeValidation";
import { DateRangeIncomplete } from "@components/shared/DateRangeSelect/DateRangeSelect.types";
import { countRecords, describePeriod, FIELD_NOTEBOOK_SECTIONS, TO_DATE_NOTE } from "@utils/reportPrecheck";

import { useEffect, useMemo, useState } from "react";
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import dayjs, { Dayjs } from "dayjs";
import { IrrigationOperationModel } from "@models/IrrigationOperation";
import DateRangeSelect from "@components/shared/DateRangeSelect/DateRangeSelect";

interface ReportHelper {
    reportType: string;
    irrigationOperationID?: string;
    fromDate?: string;
    toDate?: string;
}

const DATE_RULES = { required: true, disableFuture: true };

const IrrigationOperationsReportPage = () => {

    const { session } = useSession();
    const [showErrors, setShowErrors] = useState<boolean>(false);
    const [checking, setChecking] = useState<boolean>(false);
    // Why no report was made, e.g. no irrigations in the period.
    const [notice, setNotice] = useState<string | null>(null);

    const [reportHelper, setReportHelper] = useState<ReportHelper>({ reportType: '', irrigationOperationID: '' });
    const [loadingReport, setLoadingReport] = useState<boolean>(false);
    const [reportUUID, setReportUUID] = useState<string>('');
    const [dateRange, setDateRange] = useState<{ start: string | null, end: string | null }>({ start: null, end: null });

    const [tries, setTries] = useState<number>(0);

    const [fromDate, setFromDate] = useState<Dayjs | null>(null);
    const [toDate, setToDate] = useState<Dayjs | null>(null);
    const [dateIncomplete, setDateIncomplete] = useState<DateRangeIncomplete>({ from: false, to: false });

    const [activeEventInfo, setActiveEventInfo] = useState<EventClickArg | null>(null);

    const { fetchData: fetchDataIrrigationActivities, response: responseIrrigationActivities } = useFetch<IrrigationOperationModel[]>(
        `proxy/farmcalendar/api/v1/IrrigationOperations/?format=json&parcel=${session?.farm_parcel?.["@id"].split(':')[3]}`,
        {
            method: 'GET',
        }
    );

    const { fetchData: fetchDataGenerate, response: responseGenerate, error: errorGenerate } = useFetch<{ uuid: string }>(
        `proxy/reporting/api/v1/openagri-report/${reportHelper.reportType}/?parcel_id=${session?.farm_parcel?.["@id"].split(':')[3]}`
        + `${reportHelper.irrigationOperationID ? '&irrigation_id=' + reportHelper.irrigationOperationID : ''}`
        + `${reportHelper.fromDate ? '&from_date=' + reportHelper.fromDate : ''}`
        + `${reportHelper.toDate ? '&to_date=' + reportHelper.toDate : ''}`,
        {
            method: 'POST',
        }
    );

    const { fetchData: fetchDataReport, response: responseReport, error: errorReport } = useFetch<unknown>(
        `proxy/reporting/api/v1/openagri-report/${reportUUID}/`,
        {
            method: 'GET',
            responseType: 'blob'
        }
    );

    const { snackbarState, showSnackbar, closeSnackbar } = useSnackbar();

    const { dialogProps, showDialog } = useDialog();

    /** Calls */
    useEffect(() => {
        if (reportHelper.reportType) {
            fetchDataGenerate();
        }
    }, [reportHelper])

    useEffect(() => {
        if (reportUUID) {
            setLoadingReport(true);
            setTimeout(() => {
                setTries(tries + 1);
                fetchDataReport();
            }, 1000);
        }
    }, [reportUUID])

    /** Reacting to the responses */
    useEffect(() => {
        if (responseGenerate) {
            setReportUUID(responseGenerate.uuid);
        }
    }, [responseGenerate])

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
                    showSnackbar('error', 'Error generating report');
                } else {
                    setTimeout(() => {
                        fetchDataReport();
                    }, 5000);
                }
            }
        }
    }, [responseReport])


    /** Reacting to the errors */
    useEffect(() => {
        if (errorGenerate || errorReport) {
            setLoadingReport(false);
            showSnackbar('error', 'Error generating report');
        }
    }, [errorGenerate, errorReport])

    useEffect(() => {
        if (session?.farm_parcel) {
            fetchDataIrrigationActivities();
        }
    }, [session?.farm_parcel, dateRange])

    const calendarEvents = useMemo(() => {
        if (!Array.isArray(responseIrrigationActivities)) {
            return [];
        }
        return responseIrrigationActivities.map((event): EventInput => ({
            id: event['@id'],
            title: event.title,
            start: event.hasStartDatetime,
            end: event.hasEndDatetime,
            extendedProps: {
                details: event.details,
                activityType: event.activityType,
            }
        }));
    }, [responseIrrigationActivities]);

    const handleGenerateReport = async (reportHelper: ReportHelper) => {
        setNotice(null);
        // A report for one chosen irrigation needs no further checks.
        if (!reportHelper.irrigationOperationID) {
            setShowErrors(true);
            if (dateRangeProblem(fromDate, toDate, DATE_RULES, dateIncomplete)) return;
            const token = session?.user?.token;
            const parcelId = session?.farm_parcel?.["@id"].split(':')[3];
            if (token && parcelId) {
                setChecking(true);
                const count = await countRecords(token, FIELD_NOTEBOOK_SECTIONS.irrigation, parcelId, fromDate, toDate);
                setChecking(false);
                if (count === 0) {
                    setNotice(`Nothing to report: no irrigations are recorded for this parcel ${describePeriod(fromDate, toDate)}, so no report was made. ${TO_DATE_NOTE}`);
                    return;
                }
            }
        }
        setReportHelper(reportHelper);
    };

    const handleCloseDialog = () => {
        dialogProps.onClose();
        setNotice(null);
        setActiveEventInfo(null);
    };

    return (
        <>
            <ContentGuard condition={session?.farm_parcel}>
                <Box display={'flex'} flexDirection={'column'} gap={2}>
                    <Card variant="outlined">
                        <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <Typography variant="body1">
                                Choose a date range and press the button, select days in the calendar, or click one irrigation for its own report.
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
                                helperText={TO_DATE_NOTE}>
                            </DateRangeSelect>
                            {notice && !dialogProps.open && <Alert severity="info">{notice}</Alert>}
                            <Button
                                loading={loadingReport || checking}
                                loadingPosition="start"
                                onClick={
                                    () => handleGenerateReport(
                                        {
                                            reportType: 'irrigation-report',
                                            irrigationOperationID: activeEventInfo?.event.id.split(':')[3],
                                            fromDate: fromDate?.format('YYYY-MM-DD'),
                                            toDate: toDate?.format('YYYY-MM-DD')
                                        })
                                }
                                variant="contained">
                                {checking ? 'Checking records…' : 'Generate report'}
                            </Button>
                        </CardContent>
                    </Card>
                    <StyledFullCalendar
                        events={calendarEvents}
                        eventClick={
                            (info) => {
                                setActiveEventInfo(info);
                                setFromDate(null)
                                setToDate(null)
                                showDialog({
                                    title: `Report actions for ${info.event.title}`,
                                    variant: 'empty',
                                    children: <></>
                                });
                            }
                        }
                        onDateRangeChange={setDateRange}
                        selectable={true}
                        select={
                            (info) => {
                                setActiveEventInfo(null);
                                setFromDate(dayjs(info.start));
                                setToDate(dayjs(info.end));
                                showDialog({
                                    title: `Generate irrigation report for selected date range`,
                                    variant: 'empty',
                                    children: <></>
                                });
                            }
                        }
                    />
                </Box>
            </ContentGuard >

            <GenericDialog {...dialogProps} onClose={handleCloseDialog}>
                <>
                    <Box display={'flex'} flexDirection={'column'} gap={2}>
                        {fromDate && toDate &&
                            <Typography variant="body1">{fromDate.format('dddd D MMMM YYYY')} - {toDate.format('dddd D MMMM YYYY')}</Typography>
                        }
                        {notice && <Alert severity="info">{notice}</Alert>}
                        <Button
                            variant="contained"
                            startIcon={<InsertDriveFileIcon />}
                            onClick={
                                () => handleGenerateReport(
                                    {
                                        reportType: 'irrigation-report',
                                        irrigationOperationID: activeEventInfo?.event.id.split(':')[3],
                                        fromDate: fromDate?.format('YYYY-MM-DD'),
                                        toDate: toDate?.format('YYYY-MM-DD')
                                    })
                            }
                            loading={loadingReport || checking}
                        >
                            {checking ? 'Checking records…' : 'Generate report'}
                        </Button>
                    </Box>
                </>
            </GenericDialog>
            <GenericSnackbar
                type={snackbarState.type}
                message={snackbarState.message}
                open={snackbarState.open}
                onClose={closeSnackbar}
            />
        </>
    )
}

export default IrrigationOperationsReportPage;