import ContentGuard from '@components/shared/ContentGuard/ContentGuard';
import DateRangeSelect from '@components/shared/DateRangeSelect/DateRangeSelect';
import { useSession } from '@contexts/SessionContext';
import useSnackbar from '@hooks/useSnackbar';
import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    Checkbox,
    Divider,
    FormControlLabel,
    FormHelperText,
    Stack,
    TextField,
    Typography,
} from '@mui/material';
import { useState } from 'react';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import dayjs, { Dayjs } from 'dayjs';
import { generateFieldNotebook, QualityCertification } from '@utils/generateReport';
import { downloadJson, fieldNotebookRecords, jsonFileName } from '@utils/exportRecords';
import ReportFormatSelect, { ReportFormat } from '@components/shared/ReportFormat/ReportFormat';
import {
    countRecords,
    describeCounts,
    describePeriod,
    FIELD_NOTEBOOK_SECTIONS,
    TO_DATE_NOTE,
} from '@utils/reportPrecheck';
import { dateRangeProblem } from '@utils/dateRangeValidation';
import { DateRangeIncomplete } from '@components/shared/DateRangeSelect/DateRangeSelect.types';

const DATE_RULES = { disableFuture: true };

/** Problems with the certificate details, per field; only checked when a certificate is attached. */
const certProblems = (cert: QualityCertification) => {
    const problems: Partial<Record<keyof QualityCertification, string>> = {};
    if (!cert.cert_type?.trim()) problems.cert_type = 'Enter the certificate type.';
    if (!cert.cert_number?.trim()) problems.cert_number = 'Enter the certificate number.';
    const issue = cert.cert_issue_date ? dayjs(cert.cert_issue_date) : null;
    const expiry = cert.cert_expiry_date ? dayjs(cert.cert_expiry_date) : null;
    if (issue && expiry && issue.isValid() && expiry.isValid() && expiry.isBefore(issue, 'day')) {
        problems.cert_expiry_date = 'Must be on or after the issue date.';
    }
    return problems;
};

const emptyCert: QualityCertification = {
    cert_type: '',
    cert_number: '',
    cert_issuing_body: '',
    cert_issue_date: '',
    cert_expiry_date: '',
    cert_notes: '',
};

const FieldNotebookReportPage = () => {
    const { session } = useSession();

    const [fromDate, setFromDate] = useState<Dayjs | null>(null);
    const [toDate, setToDate] = useState<Dayjs | null>(null);
    const [dateIncomplete, setDateIncomplete] = useState<DateRangeIncomplete>({ from: false, to: false });

    const [includeIrrigation, setIncludeIrrigation] = useState<boolean>(true);
    const [includeFertilization, setIncludeFertilization] = useState<boolean>(true);
    const [includePesticides, setIncludePesticides] = useState<boolean>(true);
    const [includeObservations, setIncludeObservations] = useState<boolean>(true);

    const [attachCert, setAttachCert] = useState<boolean>(false);
    const [cert, setCert] = useState<QualityCertification>({ ...emptyCert });
    const [format, setFormat] = useState<ReportFormat>('pdf');

    const [loading, setLoading] = useState<boolean>(false);
    const [checking, setChecking] = useState<boolean>(false);
    const [showErrors, setShowErrors] = useState<boolean>(false);
    // Outcome of the last attempt: nothing to report, or what the downloaded notebook contains.
    const [outcome, setOutcome] = useState<{ severity: 'info' | 'success'; text: string } | null>(null);

    const { showSnackbar } = useSnackbar();

    const handleCertChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setCert((prev) => ({ ...prev, [name]: value }));
    };

    const parcelId = session?.farm_parcel?.['@id'].split(':')[3];

    const sections = [
        { on: includeIrrigation, section: FIELD_NOTEBOOK_SECTIONS.irrigation },
        { on: includeFertilization, section: FIELD_NOTEBOOK_SECTIONS.fertilization },
        { on: includePesticides, section: FIELD_NOTEBOOK_SECTIONS.pesticides },
        { on: includeObservations, section: FIELD_NOTEBOOK_SECTIONS.observations },
    ]
        .filter((s) => s.on)
        .map((s) => s.section);

    const dateProblem = dateRangeProblem(fromDate, toDate, DATE_RULES, dateIncomplete);
    const sectionProblem = sections.length === 0 ? 'Tick at least one section to include.' : null;
    const certErrors = attachCert && format === 'pdf' ? certProblems(cert) : {};
    const certProblem = Object.keys(certErrors).length
        ? 'Complete the certificate details, or untick "Attach quality certification".'
        : null;
    const problems = [dateProblem, sectionProblem, certProblem].filter(Boolean) as string[];
    const certError = (field: keyof QualityCertification) => (showErrors ? certErrors[field] : undefined);

    const handleGenerate = async () => {
        const token = session?.user?.token;
        if (!token || !parcelId) return;
        setShowErrors(true);
        setOutcome(null);
        if (problems.length) return;

        // Count what the notebook would contain; an empty notebook is not generated.
        setChecking(true);
        const counts = await Promise.all(
            sections.map(async (section) => ({
                section,
                count: await countRecords(token, section, parcelId, fromDate, toDate),
            })),
        );
        setChecking(false);
        const known = counts.filter((c): c is { section: typeof c.section; count: number } => c.count !== null);
        const allCounted = known.length === counts.length;
        const period = describePeriod(fromDate, toDate);
        if (allCounted && known.every((c) => c.count === 0)) {
            setOutcome({
                severity: 'info',
                text: `Nothing to report: this parcel has no ${sections.map((s) => s.plural).join(', ')} records${period ? ` ${period}` : ''}, so no notebook was made.`,
            });
            return;
        }

        setLoading(true);
        if (format === 'json') {
            // The records themselves, as Farm Calendar gives them: no PDF, nothing asked of the reporting service.
            try {
                const parcel = session.farm_parcel!;
                downloadJson(
                    await fieldNotebookRecords(token, parcel, sections, fromDate, toDate),
                    jsonFileName('field-notebook', parcel, fromDate, toDate),
                );
                setOutcome({
                    severity: 'success',
                    text: allCounted
                        ? `Records downloaded as JSON: ${describeCounts(known)}${period ? ` ${period}` : ''}.`
                        : 'Records downloaded as JSON.',
                });
            } catch (e) {
                showSnackbar('error', e instanceof Error ? e.message : "Couldn't download the records.");
            } finally {
                setLoading(false);
            }
            return;
        }
        try {
            await generateFieldNotebook(
                token,
                {
                    parcel_id: parcelId,
                    from_date: fromDate ? fromDate.format('YYYY-MM-DD') : undefined,
                    to_date: toDate ? toDate.format('YYYY-MM-DD') : undefined,
                    include_irrigation: includeIrrigation,
                    include_fertilization: includeFertilization,
                    include_pesticides: includePesticides,
                    include_observations: includeObservations,
                },
                attachCert ? cert : null,
            );
            setOutcome({
                severity: 'success',
                text: allCounted
                    ? `Field notebook downloaded with ${describeCounts(known)}${period ? ` ${period}` : ''}.`
                    : 'Field notebook downloaded.',
            });
        } catch (e) {
            showSnackbar('error', e instanceof Error ? e.message : "Couldn't make the field notebook.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <ContentGuard condition={!!session?.farm_parcel}>
                <Box display={'flex'} flexDirection={'column'} gap={2}>
                    <Card variant="outlined">
                        <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <Typography variant="body1">
                                Make a Field Notebook PDF for the selected parcel: irrigation, fertilisation, pesticide
                                applications and observations in date order.
                            </Typography>
                            <DateRangeSelect
                                fromDate={fromDate}
                                setFromDate={setFromDate}
                                toDate={toDate}
                                setToDate={setToDate}
                                onIncompleteChange={setDateIncomplete}
                                disableFuture
                                showErrors={showErrors}
                                helperText={`Leave both empty to include every record up to today. ${TO_DATE_NOTE}`}
                            />
                            <Divider />
                            <Typography variant="subtitle2">Sections to include</Typography>
                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} flexWrap="wrap">
                                <FormControlLabel
                                    control={
                                        <Checkbox
                                            checked={includeIrrigation}
                                            onChange={(e) => setIncludeIrrigation(e.target.checked)}
                                        />
                                    }
                                    label="Irrigation"
                                />
                                <FormControlLabel
                                    control={
                                        <Checkbox
                                            checked={includeFertilization}
                                            onChange={(e) => setIncludeFertilization(e.target.checked)}
                                        />
                                    }
                                    label="Fertilisation"
                                />
                                <FormControlLabel
                                    control={
                                        <Checkbox
                                            checked={includePesticides}
                                            onChange={(e) => setIncludePesticides(e.target.checked)}
                                        />
                                    }
                                    label="Pesticides"
                                />
                                <FormControlLabel
                                    control={
                                        <Checkbox
                                            checked={includeObservations}
                                            onChange={(e) => setIncludeObservations(e.target.checked)}
                                        />
                                    }
                                    label="Observations"
                                />
                            </Stack>
                            {showErrors && sectionProblem && (
                                <FormHelperText error sx={{ mt: -1 }}>
                                    {sectionProblem}
                                </FormHelperText>
                            )}
                            <Divider />
                            <ReportFormatSelect value={format} onChange={setFormat} />
                            <Divider />
                            <FormControlLabel
                                control={
                                    <Checkbox checked={attachCert} onChange={(e) => setAttachCert(e.target.checked)} />
                                }
                                label="Attach quality certification"
                                disabled={format === 'json'}
                            />
                            {attachCert && format === 'pdf' && (
                                <Stack direction={'column'} spacing={2}>
                                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                        <TextField
                                            fullWidth
                                            required
                                            label="Certificate type"
                                            name="cert_type"
                                            value={cert.cert_type ?? ''}
                                            onChange={handleCertChange}
                                            error={Boolean(certError('cert_type'))}
                                            helperText={certError('cert_type')}
                                        />
                                        <TextField
                                            fullWidth
                                            required
                                            label="Certificate number"
                                            name="cert_number"
                                            value={cert.cert_number ?? ''}
                                            onChange={handleCertChange}
                                            error={Boolean(certError('cert_number'))}
                                            helperText={certError('cert_number')}
                                        />
                                    </Stack>
                                    <TextField
                                        fullWidth
                                        label="Issuing body"
                                        name="cert_issuing_body"
                                        value={cert.cert_issuing_body ?? ''}
                                        onChange={handleCertChange}
                                    />
                                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                        <TextField
                                            fullWidth
                                            label="Issue date"
                                            name="cert_issue_date"
                                            type="date"
                                            slotProps={{ inputLabel: { shrink: true } }}
                                            value={cert.cert_issue_date ?? ''}
                                            onChange={handleCertChange}
                                        />
                                        <TextField
                                            fullWidth
                                            label="Expiry date"
                                            name="cert_expiry_date"
                                            type="date"
                                            slotProps={{ inputLabel: { shrink: true } }}
                                            value={cert.cert_expiry_date ?? ''}
                                            onChange={handleCertChange}
                                            error={Boolean(certError('cert_expiry_date'))}
                                            helperText={certError('cert_expiry_date')}
                                        />
                                    </Stack>
                                    <TextField
                                        fullWidth
                                        multiline
                                        rows={3}
                                        label="Notes"
                                        name="cert_notes"
                                        value={cert.cert_notes ?? ''}
                                        onChange={handleCertChange}
                                    />
                                </Stack>
                            )}
                            {showErrors && problems.length > 0 && (
                                <Alert severity="error">
                                    {problems.length === 1 ? (
                                        problems[0]
                                    ) : (
                                        <Box component="ul" sx={{ m: 0, pl: 2 }}>
                                            {problems.map((p) => (
                                                <li key={p}>{p}</li>
                                            ))}
                                        </Box>
                                    )}
                                </Alert>
                            )}
                            {outcome && <Alert severity={outcome.severity}>{outcome.text}</Alert>}
                            <Box>
                                <Button
                                    variant="contained"
                                    startIcon={<InsertDriveFileIcon />}
                                    loading={loading || checking}
                                    loadingPosition="start"
                                    onClick={handleGenerate}
                                    disabled={!parcelId}
                                >
                                    {checking
                                        ? 'Checking records…'
                                        : loading
                                          ? format === 'json'
                                              ? 'Downloading the records…'
                                              : 'Making the notebook…'
                                          : format === 'json'
                                            ? 'Download records (JSON)'
                                            : 'Generate field notebook'}
                                </Button>
                            </Box>
                        </CardContent>
                    </Card>
                </Box>
            </ContentGuard>
        </>
    );
};

export default FieldNotebookReportPage;
