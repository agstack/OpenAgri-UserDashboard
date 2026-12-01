import { useEffect, useState } from "react";
import { Alert, Button, Snackbar } from "@mui/material";

const CHECK_EVERY_MS = 30 * 60 * 1000;
const RELOAD_GUARD_KEY = 'oa-chunk-reload-at';

/**
 * Tells people when a new version of the dashboard has been installed in the background,
 * and lets them reload when it suits them (never in the middle of filling in a form).
 * Also recovers a tab left open across a deploy: if a page of the old version can no
 * longer be downloaded, the app reloads once to get the new version.
 */
const AppUpdateNotice = () => {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (!('serviceWorker' in navigator)) return;

        let hadController = !!navigator.serviceWorker.controller;
        const onControllerChange = () => {
            // The first time a worker takes control is the first install, not an update.
            if (hadController) setOpen(true);
            hadController = true;
        };

        const check = () => {
            if (!navigator.onLine) return;
            navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => { });
        };
        const onVisible = () => { if (document.visibilityState === 'visible') check(); };

        const onPreloadError = (event: Event) => {
            const last = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) ?? 0);
            if (Date.now() - last < 60_000) return;   // reloaded a moment ago: let the error page show
            event.preventDefault();
            sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
            window.location.reload();
        };

        navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
        document.addEventListener('visibilitychange', onVisible);
        window.addEventListener('vite:preloadError', onPreloadError);
        const timer = window.setInterval(check, CHECK_EVERY_MS);
        return () => {
            navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
            document.removeEventListener('visibilitychange', onVisible);
            window.removeEventListener('vite:preloadError', onPreloadError);
            window.clearInterval(timer);
        };
    }, []);

    return (
        <Snackbar
            open={open}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            // Above the phone bottom bar.
            sx={{ bottom: { xs: 88, md: 24 } }}
        >
            <Alert
                severity="info"
                variant="filled"
                onClose={() => setOpen(false)}
                action={<Button color="inherit" size="small" onClick={() => window.location.reload()}>Reload</Button>}
                sx={{ alignItems: 'center' }}
            >
                A new version of the dashboard is ready.
            </Alert>
        </Snackbar>
    );
};

export default AppUpdateNotice;
