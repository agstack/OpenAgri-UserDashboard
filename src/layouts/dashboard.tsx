import { Outlet, useLocation, useNavigate } from 'react-router';
import { DashboardLayout, DashboardSidebarPageItem } from '@toolpad/core/DashboardLayout';
import type { NavigationPageItem } from '@toolpad/core/AppProvider';
import { Breadcrumb, PageContainer } from '@toolpad/core/PageContainer';
import ToolbarActions from '@components/dashboard/ToolbarActions/ToolbarActions';
import { useSession } from '@contexts/SessionContext';
import Redirect from '@components/shared/Redirect/Redirect';
import { jwtDecode } from 'jwt-decode';
import Footer from '@components/shared/Footer';
import { useEffect, useState, useCallback, useMemo } from 'react';
import { Box } from '@mui/material';
import { ParcelPickerProvider } from '@components/dashboard/ParcelPicker/ParcelPicker';
import { GuidedTourProvider } from '@components/dashboard/GuidedTour/GuidedTour';
import MobileBottomNav from '@components/dashboard/MobileBottomNav/MobileBottomNav';
import { canOpen, pageMetaFor } from '@navigation';
import { NoAccessPage } from '@pages/errors/ErrorPages.tsx';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { clearUserCaches } from '@utils/pwaCache';
import { HttpError } from '@utils/httpError';
import { publishNotice, removeNotice } from '@utils/notices';
import { rememberPage } from '@utils/feedbackContext';
import { setInstallationMapboxToken } from '@utils/mapBackground';

export type DashboardContextType = {
    setPageTitle: (title: string | undefined) => void;
    setBreadcrumbs: (breadcrumbs: Breadcrumb[] | undefined) => void;
};

export default function DashLayout() {
    const { session, setSession } = useSession();
    const navigate = useNavigate();
    const location = useLocation();

    const { showSnackbar } = useSnackbar();

    const [pageTitle, setPageTitle] = useState<string | undefined>(undefined);
    const [breadcrumbs, setBreadcrumbs] = useState<Breadcrumb[] | undefined>(undefined);

    const { fetchData, response, error } = useFetch<any>('me/', {
        method: 'GET',
    });

    // "Feedback" offers the page the person was on before (the address only, without record IDs in the report).
    useEffect(() => {
        if (!location.pathname.startsWith('/feedback')) rememberPage(location.pathname);
    }, [location.pathname]);

    useEffect(() => {
        if (session) {
            fetchData();
        }
    }, []);

    useEffect(() => {
        if (session && response) {
            // A message from the person running the installation (maintenance, say), for everyone signed in.
            if (response.notice) {
                publishNotice({
                    id: 'operator',
                    kind: 'info',
                    title: 'Message from the operator',
                    text: String(response.notice),
                });
            } else {
                removeNotice('operator');
            }
            // Saved under Settings, Installation; before setSession, so the bell's hints already know it.
            if ('installation' in response) setInstallationMapboxToken(response.installation?.mapbox_token);
            setSession((prevSession) => {
                if (prevSession) {
                    return {
                        ...prevSession,
                        services: response.services,
                        ...('installation' in response ? { installation: response.installation ?? undefined } : {}),
                        // Who is signed in, for the account menu (only display fields are kept).
                        profile: response.user
                            ? {
                                  username: response.user.username,
                                  first_name: response.user.first_name,
                                  last_name: response.user.last_name,
                                  is_read_only: response.user.is_read_only,
                                  is_platform_admin: response.user.is_platform_admin,
                              }
                            : prevSession.profile,
                    };
                }
                return null;
            });
        }
    }, [response]);

    useEffect(() => {
        if (error) {
            // Sign out only when the server rejects the session. A server error, a busy GateKeeper
            // (429, also while renewing the session) or a dropped connection must not throw the user
            // out (and clear their offline data): say what went wrong and keep the session.
            const status = error instanceof HttpError ? error.status : undefined;
            if (status !== 401 && status !== 403) {
                showSnackbar('error', error.message);
                return;
            }
            clearUserCaches().finally(() => {
                setSession(null);
                navigate('/');
            });
        }
    }, [error]);

    const renderPageItem = useCallback((item: NavigationPageItem) => {
        if ((item as any).disabled) {
            return <DashboardSidebarPageItem item={item} disabled />;
        }
        return <DashboardSidebarPageItem item={item} />;
    }, []);

    // Titles and breadcrumbs come from our menu, which knows groups such as "My farm".
    const pageMeta = useMemo(() => pageMetaFor(location.pathname), [location.pathname]);
    // A page hidden from this account's menu can't be opened by typing its address either.
    const allowed = canOpen(session, location.pathname);

    const callbackURL = `?callbackURL=${encodeURIComponent(location.pathname)}`;

    if (!session || !session.user || !session.user.token) {
        return <Redirect to={'/sign-in' + callbackURL} />;
    } else {
        try {
            // Decode the token to get its payload
            const decodedToken = jwtDecode(session.user.token);

            if ((decodedToken.exp ?? 0) < Date.now() / 1000) {
                if (navigator.onLine) {
                    return <Redirect to={'/session-refresh' + callbackURL} />;
                }
            }
        } catch (error) {
            // Token is invalid; redirect to sign-in
            return <Redirect to={'/sign-in' + callbackURL} />;
        }
    }

    return (
        // The provider wraps the whole layout: the header button and the pages both open the same picker.
        <ParcelPickerProvider>
            {/* Inside the picker: the tour's last step can open it. */}
            <GuidedTourProvider>
                <DashboardLayout
                    renderPageItem={renderPageItem}
                    slots={{
                        toolbarActions: ToolbarActions,
                    }}
                >
                    {/* Extra space at the bottom on phones so the bottom bar never covers content. */}
                    <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, pb: { xs: 9, md: 0 } }}>
                        <PageContainer
                            title={pageTitle ?? pageMeta.title}
                            breadcrumbs={breadcrumbs ?? pageMeta.breadcrumbs}
                        >
                            {allowed ? <Outlet context={{ setPageTitle, setBreadcrumbs }} /> : <NoAccessPage />}
                        </PageContainer>
                        <Footer compact />
                    </Box>
                    <MobileBottomNav />
                </DashboardLayout>
            </GuidedTourProvider>
        </ParcelPickerProvider>
    );
}
