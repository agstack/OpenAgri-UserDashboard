import { ReactRouterAppProvider } from '@toolpad/core/react-router';
import { Outlet } from 'react-router';
import { themes } from '@theme/theme';
import { useEffect, useState, useMemo } from 'react';
import SessionContext, { Session } from '@contexts/SessionContext';
import { NotificationProvider } from '@contexts/NotificationContext';
import AppUpdateNotice from '@components/shared/AppUpdateNotice/AppUpdateNotice';
import AnalyticsConsent from '@components/shared/AnalyticsConsent/AnalyticsConsent';
import { buildNavigation } from './navigation';
import { readSavedSession } from '@utils/savedSession';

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

    // Only the menu entries this account can use are shown (see navigation.tsx).
    const navigation = useMemo(() => buildNavigation(session), [session]);

    return (
        <ReactRouterAppProvider theme={themes} navigation={navigation} branding={BRANDING}>
            <SessionContext.Provider value={{ session, setSession }}>
                <NotificationProvider>
                    <Outlet />
                    <AppUpdateNotice />
                    <AnalyticsConsent />
                </NotificationProvider>
            </SessionContext.Provider>
        </ReactRouterAppProvider>
    );
}
