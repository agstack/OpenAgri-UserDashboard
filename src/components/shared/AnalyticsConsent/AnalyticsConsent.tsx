import { useEffect } from 'react';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { Box, Button, IconButton, Link, Paper, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { pageMetaFor } from '@navigation';
import { EVALUATION_SERVICE } from '@utils/serviceNotice';
import {
    ANALYTICS_ENABLED,
    applyAnalyticsChoice,
    chooseAnalytics,
    closeCookieSettings,
    sendPageView,
    useAnalyticsChoice,
    useCookieSettingsOpen,
} from '@utils/analytics';

/** Names of the pages outside the menu, for the statistics (the address alone says little). */
const PUBLIC_PAGES: Record<string, string> = {
    '/sign-in': 'Sign in',
    '/sign-up': 'Register',
    '/privacy': 'Privacy notice',
    '/session-refresh': 'Signing in again',
};

/** The menu's name for a page (a detail page takes its list's name), never a farm's or record's name. */
const pageTitle = (path: string): string => {
    const meta = pageMetaFor(path);
    const owner = meta.breadcrumbs[meta.breadcrumbs.length - 1]?.title;
    return meta.title ?? PUBLIC_PAGES[path] ?? owner ?? 'OpenAgri';
};

/**
 * The visitor-statistics banner and page counting, where VITE_GA_MEASUREMENT_ID is set (see utils/analytics).
 * The banner asks until the visitor accepts or rejects (both buttons alike) and comes back with "Cookie settings".
 * It does not block the page: without an answer nothing is sent.
 */
const AnalyticsConsent = () => {
    if (!ANALYTICS_ENABLED) return null;
    return <AnalyticsConsentBanner />;
};

const AnalyticsConsentBanner = () => {
    const choice = useAnalyticsChoice();
    const settingsOpen = useCookieSettingsOpen();
    const { pathname } = useLocation();

    // Start or stop to match the choice: on opening, after Accept or Reject, and when another tab changes it.
    useEffect(() => {
        applyAnalyticsChoice();
    }, [choice]);

    // Count each page while accepted (also the page where Accept was clicked).
    useEffect(() => {
        if (choice === 'yes') sendPageView(pathname, pageTitle(pathname));
    }, [pathname, choice]);

    if (choice && !settingsOpen) return null;

    return (
        <Paper
            role="region"
            aria-label="Visitor statistics"
            elevation={8}
            sx={{
                position: 'fixed',
                left: { xs: 8, sm: '50%' },
                right: { xs: 8, sm: 'auto' },
                bottom: { xs: 8, sm: 16 },
                transform: { sm: 'translateX(-50%)' },
                width: { sm: 'min(640px, calc(100vw - 32px))' },
                zIndex: (theme) => theme.zIndex.snackbar,
                p: 2,
                pr: settingsOpen ? 5 : 2,
            }}
        >
            {settingsOpen && (
                <IconButton
                    aria-label="Close"
                    size="small"
                    onClick={closeCookieSettings}
                    sx={{ position: 'absolute', top: 8, right: 8 }}
                >
                    <CloseIcon fontSize="small" />
                </IconButton>
            )}
            <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600, mb: 0.5 }}>
                Visitor statistics
            </Typography>
            <Typography variant="body2" sx={{ mb: 1.5 }}>
                May we count visits with Google Analytics? It sets cookies in this browser and sends Google the pages
                you open (without farm, parcel or record details), your browser and device type, and your approximate
                location. Nothing is sent unless you accept. You can change your choice at any time with "Cookie
                settings" at the bottom of the page.
                {EVALUATION_SERVICE && (
                    <>
                        {' '}
                        More in the{' '}
                        <Link component={RouterLink} to="/privacy">
                            privacy notice
                        </Link>
                        .
                    </>
                )}
            </Typography>
            {settingsOpen && choice && (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                    Your choice now: <strong>{choice === 'yes' ? 'accepted' : 'rejected'}</strong>.
                </Typography>
            )}
            {/* Both answers look the same: rejecting is as easy as accepting. */}
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                <Button variant="contained" onClick={() => chooseAnalytics('no')}>
                    Reject
                </Button>
                <Button variant="contained" onClick={() => chooseAnalytics('yes')}>
                    Accept
                </Button>
            </Box>
        </Paper>
    );
};

export default AnalyticsConsent;
