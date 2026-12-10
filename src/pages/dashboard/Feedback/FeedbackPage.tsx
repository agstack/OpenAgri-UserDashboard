import { useMemo, useState } from 'react';
import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    MenuItem,
    Stack,
    TextField,
    ToggleButton,
    ToggleButtonGroup,
    Typography,
} from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import useSnackbar from '@hooks/useSnackbar';
import { pageMetaFor } from '@navigation';
import { appBuild, lastError, lastPage } from '@utils/feedbackContext';
import { Feedback, FEEDBACK_AREAS, FeedbackKind, feedbackText, issueUrl, pageWithoutIds } from '@utils/feedback';

/** The page the person came from, by name and address (without record IDs), e.g. "Weather (/weather-data)". */
const pageLabel = (path: string): string => {
    if (!path) return '';
    const address = pageWithoutIds(path);
    const meta = pageMetaFor(path);
    const name = meta.title ?? meta.breadcrumbs[meta.breadcrumbs.length - 1]?.title;
    return name ? `${name} (${address})` : address;
};

const WORDS: Record<
    FeedbackKind,
    { main: string; mainExample: string; extra: string; extraExample: string; extraHelp: string; pageHelp: string }
> = {
    problem: {
        main: 'What happened?',
        mainExample: 'For example: the forecast stays empty and the page keeps loading.',
        extra: 'What were you doing?',
        extraExample: 'For example: opening the weather for my olive grove.',
        extraHelp: 'Optional, but it helps to find the cause.',
        pageHelp: 'The page the problem is on. Change it if it was another one.',
    },
    idea: {
        main: 'What would you like OpenAgri to do?',
        mainExample: 'For example: warn me a day before frost is expected.',
        extra: 'How would it help you?',
        extraExample: 'For example: I could cover young plants in time.',
        extraHelp: 'Optional, but it helps to weigh the idea.',
        pageHelp: 'The page the idea is about, if any.',
    },
};

/**
 * "Feedback": a problem or an idea, in the person's words, plus a few details the app adds by itself (the page,
 * this installation, the app's build, the browser, the time and, for a problem, the last error message shown),
 * never anything about the person or the farm. It opens a new issue at AgStack, filled in, for the person to read
 * and submit with their own GitHub account; without one, they copy the report into a message.
 */
const FeedbackPage = () => {
    const { showSnackbar } = useSnackbar();
    const [kind, setKind] = useState<FeedbackKind>('problem');
    const [areaKey, setAreaKey] = useState('');
    const [main, setMain] = useState('');
    const [extra, setExtra] = useState('');
    // Offered once, when the page opens: the page before this one. The person can change it.
    const [page, setPage] = useState(() => pageLabel(lastPage()));
    const [showErrors, setShowErrors] = useState(false);

    const fixed = useMemo(
        () => ({
            installation: window.location.host,
            build: appBuild(),
            browser: navigator.userAgent,
            time: new Date().toISOString(),
            lastError: lastError(),
        }),
        [],
    );

    const words = WORDS[kind];
    const area = FEEDBACK_AREAS.find((a) => a.key === areaKey);
    const ready = !!area && main.trim() !== '';
    const feedback: Feedback | undefined = area
        ? { kind, area, main, extra, context: { ...fixed, page: page.trim() } }
        : undefined;

    const check = (): boolean => {
        setShowErrors(true);
        return ready;
    };

    const copy = async () => {
        if (!check() || !feedback) return;
        try {
            await navigator.clipboard.writeText(feedbackText(feedback));
            showSnackbar('success', 'Report copied. Paste it into a message to the person who gave you access.');
        } catch {
            showSnackbar('error', 'Couldn\'t copy the report. Select the text under "Your report" and copy it.');
        }
    };

    return (
        <Stack spacing={2} sx={{ maxWidth: 760 }}>
            <Typography color="text.secondary">
                Something not working, or an idea for OpenAgri? Tell the people who develop it at AgStack, the Linux
                Foundation&apos;s open-source agriculture project.
            </Typography>

            <Alert severity="warning">
                Reports on GitHub are public. Don&apos;t include passwords, names, addresses, phone numbers or other
                personal details. The app adds only the details listed under &quot;Your report&quot;.
            </Alert>

            <Card variant="outlined">
                <CardContent>
                    <Stack spacing={2}>
                        <ToggleButtonGroup
                            exclusive
                            color="primary"
                            value={kind}
                            onChange={(_e, value: FeedbackKind | null) => value && setKind(value)}
                            aria-label="Kind of feedback"
                            sx={{ flexWrap: 'wrap' }}
                        >
                            <ToggleButton value="problem" sx={{ gap: 1, textTransform: 'none' }}>
                                <ReportProblemOutlinedIcon fontSize="small" />
                                Something isn&apos;t working
                            </ToggleButton>
                            <ToggleButton value="idea" sx={{ gap: 1, textTransform: 'none' }}>
                                <LightbulbOutlinedIcon fontSize="small" />
                                Suggest an improvement
                            </ToggleButton>
                        </ToggleButtonGroup>
                        {kind === 'idea' && (
                            <Typography variant="body2" color="text.secondary">
                                Ideas go to the list of the people who develop OpenAgri at AgStack; they decide what to
                                build next.
                            </Typography>
                        )}
                        <TextField
                            select
                            required
                            label="What is it about?"
                            value={areaKey}
                            onChange={(e) => setAreaKey(e.target.value)}
                            error={showErrors && !area}
                            helperText={showErrors && !area ? 'Choose what it is about.' : ' '}
                        >
                            {FEEDBACK_AREAS.map((a) => (
                                <MenuItem key={a.key} value={a.key}>
                                    {a.label}
                                </MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            required
                            multiline
                            minRows={3}
                            label={words.main}
                            placeholder={words.mainExample}
                            value={main}
                            onChange={(e) => setMain(e.target.value)}
                            error={showErrors && main.trim() === ''}
                            helperText={showErrors && main.trim() === '' ? 'Please describe it.' : 'Required.'}
                        />
                        <TextField
                            multiline
                            minRows={2}
                            label={words.extra}
                            placeholder={words.extraExample}
                            value={extra}
                            onChange={(e) => setExtra(e.target.value)}
                            helperText={words.extraHelp}
                        />
                        <TextField
                            label="Which page?"
                            placeholder="For example: Weather"
                            value={page}
                            onChange={(e) => setPage(e.target.value)}
                            helperText={words.pageHelp}
                        />
                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                            {feedback && ready ? (
                                <Button
                                    component="a"
                                    variant="contained"
                                    startIcon={<OpenInNewIcon />}
                                    href={issueUrl(feedback)}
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
                        feedback
                            ? feedbackText(feedback)
                            : 'Choose what it is about and describe it; the report appears here.'
                    }
                    slotProps={{ input: { readOnly: true, sx: { fontFamily: 'monospace', fontSize: 13 } } }}
                    aria-label="Your report"
                />
            </Box>
        </Stack>
    );
};

export default FeedbackPage;
