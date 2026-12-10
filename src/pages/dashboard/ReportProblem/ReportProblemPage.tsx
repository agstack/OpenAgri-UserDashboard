import { useMemo, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, MenuItem, Stack, TextField, Typography } from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import useSnackbar from '@hooks/useSnackbar';
import { appBuild, lastError, lastPage } from '@utils/problemContext';
import { issueUrl, pageWithoutIds, PROBLEM_AREAS, ProblemReport, reportText } from '@utils/problemReport';

/**
 * "Report a problem": a short description from the person, plus a few details the app adds by itself (the page,
 * this installation, the app's build, the browser, the time and the last error message shown), never anything about
 * the person or the farm. It opens a new issue at AgStack, filled in, for the person to read and submit with their
 * own GitHub account; without one, they copy the report into a message.
 */
const ReportProblemPage = () => {
    const { showSnackbar } = useSnackbar();
    const [areaKey, setAreaKey] = useState('');
    const [doing, setDoing] = useState('');
    const [happened, setHappened] = useState('');
    const [showErrors, setShowErrors] = useState(false);

    // Taken once, when the page opens: the page before this one and the last error message shown.
    const context = useMemo(
        () => ({
            page: pageWithoutIds(lastPage()),
            installation: window.location.host,
            build: appBuild(),
            browser: navigator.userAgent,
            time: new Date().toISOString(),
            lastError: lastError(),
        }),
        [],
    );

    const area = PROBLEM_AREAS.find((a) => a.key === areaKey);
    const ready = !!area && happened.trim() !== '';
    const report: ProblemReport | undefined = area ? { area, doing, happened, context } : undefined;

    const check = (): boolean => {
        setShowErrors(true);
        return ready;
    };

    const copy = async () => {
        if (!check() || !report) return;
        try {
            await navigator.clipboard.writeText(reportText(report));
            showSnackbar('success', 'Report copied. Paste it into a message to the person who gave you access.');
        } catch {
            showSnackbar('error', 'Couldn\'t copy the report. Select the text under "Your report" and copy it.');
        }
    };

    return (
        <Stack spacing={2} sx={{ maxWidth: 760 }}>
            <Typography color="text.secondary">
                Something not working as it should? Describe it here. The report goes to the people who develop OpenAgri
                at AgStack, the Linux Foundation&apos;s open-source agriculture project.
            </Typography>

            <Alert severity="warning">
                Reports on GitHub are public. Don&apos;t include passwords, names, addresses, phone numbers or other
                personal details. The app adds only the details listed under &quot;Your report&quot;.
            </Alert>

            <Card variant="outlined">
                <CardContent>
                    <Stack spacing={2}>
                        <TextField
                            select
                            required
                            label="What is it about?"
                            value={areaKey}
                            onChange={(e) => setAreaKey(e.target.value)}
                            error={showErrors && !area}
                            helperText={showErrors && !area ? 'Choose what the problem is about.' : ' '}
                        >
                            {PROBLEM_AREAS.map((a) => (
                                <MenuItem key={a.key} value={a.key}>
                                    {a.label}
                                </MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            required
                            multiline
                            minRows={3}
                            label="What happened?"
                            placeholder="For example: the forecast stays empty and the page keeps loading."
                            value={happened}
                            onChange={(e) => setHappened(e.target.value)}
                            error={showErrors && happened.trim() === ''}
                            helperText={showErrors && happened.trim() === '' ? 'Describe what happened.' : 'Required.'}
                        />
                        <TextField
                            multiline
                            minRows={2}
                            label="What were you doing?"
                            placeholder="For example: opening the weather for my olive grove."
                            value={doing}
                            onChange={(e) => setDoing(e.target.value)}
                            helperText="Optional, but it helps to find the cause."
                        />
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                            {report && ready ? (
                                <Button
                                    component="a"
                                    variant="contained"
                                    startIcon={<OpenInNewIcon />}
                                    href={issueUrl(report)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    Continue on GitHub
                                </Button>
                            ) : (
                                <Button variant="contained" startIcon={<OpenInNewIcon />} onClick={check}>
                                    Continue on GitHub
                                </Button>
                            )}
                            <Button variant="outlined" startIcon={<ContentCopyIcon />} onClick={copy}>
                                Copy report
                            </Button>
                        </Stack>
                        <Typography variant="body2" color="text.secondary">
                            &quot;Continue on GitHub&quot; opens the report at AgStack, filled in, for you to read and
                            submit; it needs a free GitHub account. No account? Use &quot;Copy report&quot; and send it
                            to the person who gave you access to OpenAgri.
                        </Typography>
                    </Stack>
                </CardContent>
            </Card>

            <Box>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                    Your report
                </Typography>
                <TextField
                    multiline
                    fullWidth
                    minRows={8}
                    value={
                        report
                            ? reportText(report)
                            : 'Choose what the problem is about and describe what happened; the report appears here.'
                    }
                    slotProps={{ input: { readOnly: true, sx: { fontFamily: 'monospace', fontSize: 13 } } }}
                    aria-label="Your report"
                />
            </Box>
        </Stack>
    );
};

export default ReportProblemPage;
