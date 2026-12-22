import { ReactRouterAppProvider } from '@toolpad/core/react-router';
import { GlobalStyles } from '@mui/material';
import { Outlet } from 'react-router';
import { themes } from '@theme/theme';
import { useEffect, useState, useMemo } from 'react';
import SessionContext, { Session } from '@contexts/SessionContext';
import { NotificationProvider } from '@contexts/NotificationContext';
import AppUpdateNotice from '@components/shared/AppUpdateNotice/AppUpdateNotice';
import AnalyticsConsent from '@components/shared/AnalyticsConsent/AnalyticsConsent';
import { buildNavigation } from './navigation';
import { readSavedSession } from '@utils/savedSession';
import { SESSION_ENDED_EVENT, SESSION_RENEWED_EVENT, SessionTokens } from '@utils/tokenRefresh';
import { clearUserCaches } from '@utils/pwaCache';
import { BADGE_ATTRIBUTE } from '@utils/recaptcha';

// Google's reCAPTCHA badge only while the sign-in page is open (see src/utils/recaptcha.ts).
const BADGE_OUTSIDE_SIGN_IN = { [`body:not([${BADGE_ATTRIBUTE}]) .grecaptcha-badge`]: { visibility: 'hidden' } };

const BRANDING = {
    logo: <img className="" src="/logo-color.png" alt="OpenAgri" />,
    title: '',
};

export default function App() {
    const [session, setSession] = useState<Session | null>(readSavedSession);

    useEffect(() => {
        if (session) {
            localStorage.setItem('session', JSON.stringify(session));
        } else {
            localStorage.removeItem('session');
        }
    }, [session]);

    // Keep open tabs in step: a parcel chosen, a refreshed sign-in or a sign-out in one tab
    // applies to all of them, instead of tabs overwriting each other's saved session.
    useEffect(() => {
        const onStorage = (event: StorageEvent) => {
            if (event.key !== 'session') return;
            try {
                setSession(event.newValue ? JSON.parse(event.newValue) : null);
            } catch {
                // Ignore a malformed value; this tab keeps its own session.
            }
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, []);

    // A request that renewed the sign-in (see fetchWithSession) hands the new tokens to the signed-in state here.
    useEffect(() => {
        const onRenewed = (event: Event) => {
            const tokens = (event as CustomEvent<SessionTokens>).detail;
            setSession((prev) =>
                prev ? { ...prev, user: { ...prev.user, token: tokens.access, refresh_token: tokens.refresh } } : null,
            );
        };
        // A refused refresh means the session is over: sign out (with the offline data, as signing out does)
        // instead of leaving a signed-in screen whose every request fails; the layout then opens sign-in.
        const onEnded = () => {
            clearUserCaches().finally(() => setSession(null));
        };
        window.addEventListener(SESSION_RENEWED_EVENT, onRenewed);
        window.addEventListener(SESSION_ENDED_EVENT, onEnded);
        return () => {
            window.removeEventListener(SESSION_RENEWED_EVENT, onRenewed);
            window.removeEventListener(SESSION_ENDED_EVENT, onEnded);
        };
    }, []);

    // Only the menu entries this account can use are shown (see navigation.tsx).
    const navigation = useMemo(() => buildNavigation(session), [session]);

    return (
        <ReactRouterAppProvider theme={themes} navigation={navigation} branding={BRANDING}>
            <SessionContext.Provider value={{ session, setSession }}>
                <GlobalStyles styles={BADGE_OUTSIDE_SIGN_IN} />
                <NotificationProvider>
                    <Outlet />
                    <AppUpdateNotice />
                    <AnalyticsConsent />
                </NotificationProvider>
            </SessionContext.Provider>
        </ReactRouterAppProvider>
    );
}
