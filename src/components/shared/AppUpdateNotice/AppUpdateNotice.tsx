import { useEffect } from 'react';
import { useNotify } from '@contexts/NotificationContext';
import { publishNotice } from '@utils/notices';

const CHECK_EVERY_MS = 30 * 60 * 1000;
const RELOAD_GUARD_KEY = 'oa-chunk-reload-at';
/** A new version that is ready this soon after the page opened, before any click or key, takes over at once. */
const FRESH_MS = 30_000;
const UPDATE_RELOAD_KEY = 'oa-update-reload-at';

/**
 * Brings new versions of the dashboard in. It checks for one when the page opens, when someone
 * comes back to the tab, and every 30 minutes. A version that arrives right after opening, before
 * the person has clicked or typed anything, replaces the old one straight away (otherwise the first
 * visit after an update would still show the old version). Later, it says a new version is ready
 * in the notices (the bell), with a Reload action, and lets people reload when it suits them, never in the
 * middle of filling in a form.
 * Also recovers a tab left open across a deploy: if a page of the old version can no
 * longer be downloaded, the app reloads once to get the new version.
 */
const AppUpdateNotice = () => {
    const notify = useNotify();

    useEffect(() => {
        if (!('serviceWorker' in navigator)) return;

        const openedAt = Date.now();
        let touched = false;
        const onTouch = () => {
            touched = true;
        };

        let hadController = !!navigator.serviceWorker.controller;
        const onControllerChange = () => {
            // The first time a worker takes control is the first install, not an update.
            if (!hadController) {
                hadController = true;
                return;
            }
            const fresh = !touched && Date.now() - openedAt < FRESH_MS;
            const reloadedAt = Number(sessionStorage.getItem(UPDATE_RELOAD_KEY) ?? 0);
            if (fresh && Date.now() - reloadedAt > 60_000) {
                sessionStorage.setItem(UPDATE_RELOAD_KEY, String(Date.now()));
                window.location.reload();
                return;
            }
            publishNotice({
                id: 'update',
                kind: 'update',
                title: 'A new version of the dashboard is ready',
                text: 'Reload when it suits you; it takes a moment.',
                action: { label: 'Reload', run: () => window.location.reload() },
            });
            notify('info', 'A new version of the dashboard is ready: see the bell at the top.');
        };

        const check = () => {
            if (!navigator.onLine) return;
            navigator.serviceWorker
                .getRegistration()
                .then((r) => r?.update())
                .catch(() => {});
        };
        const onVisible = () => {
            if (document.visibilityState === 'visible') check();
        };

        const onPreloadError = (event: Event) => {
            const last = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) ?? 0);
            if (Date.now() - last < 60_000) return; // reloaded a moment ago: let the error page show
            event.preventDefault();
            sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
            window.location.reload();
        };

        navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
        document.addEventListener('visibilitychange', onVisible);
        window.addEventListener('vite:preloadError', onPreloadError);
        window.addEventListener('pointerdown', onTouch, true);
        window.addEventListener('keydown', onTouch, true);
        check();
        const timer = window.setInterval(check, CHECK_EVERY_MS);
        return () => {
            navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
            document.removeEventListener('visibilitychange', onVisible);
            window.removeEventListener('vite:preloadError', onPreloadError);
            window.removeEventListener('pointerdown', onTouch, true);
            window.removeEventListener('keydown', onTouch, true);
            window.clearInterval(timer);
        };
    }, []);

    return null;
};

export default AppUpdateNotice;
