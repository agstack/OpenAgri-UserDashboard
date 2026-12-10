import { Alert, Box, Button, CircularProgress, Typography } from '@mui/material';
import { HttpError, sessionRenewalMessage } from '@utils/httpError';
import { clearUserCaches } from '@utils/pwaCache';
import { safeRedirectPath } from '@utils/safeRedirect';
import { refreshSession, SessionTokens } from '@utils/tokenRefresh';

import logo from '/logo-color.png';

import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { useSession } from '@contexts/SessionContext';
import { getApiUrl } from '@utils/apiUrl';

/**
 * Shown when the access token has expired: renews it with the shared refresh (which keeps a
 * rotated refresh token), then returns to the page the person was on. If GateKeeper refuses the
 * refresh token, the session is over: it is cleared, with the offline data, and sign-in opens.
 * If GateKeeper is busy, failing or can't be reached, the session is kept and the page says why,
 * with a button to try again; while offline it waits and tries again when the connection is back.
 */
const TokenRefreshPage = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { session, setSession } = useSession();
    const callback = safeRedirectPath(searchParams.get('callbackURL'));
    const started = useRef(false);
    // Why the last try didn't renew the session (it is kept), or null while trying.
    const [problem, setProblem] = useState<string | null>(null);

    const renew = async () => {
        setProblem(null);
        const access = session?.user?.token;
        const refresh = session?.user?.refresh_token;
        const apiUrl = getApiUrl();
        let tokens: SessionTokens | null;
        try {
            tokens = access ? await refreshSession(apiUrl, { access, refresh }) : null;
        } catch (err) {
            // Not refused, only not renewed: keep the session. Offline, the 'online' listener tries again.
            if (navigator.onLine) setProblem(err instanceof HttpError ? err.message : sessionRenewalMessage(0));
            return;
        }
        if (!tokens) {
            // Refused: the session is over. Clear it so sign-in starts afresh, and with it the
            // offline data, as signing out does.
            await clearUserCaches().catch(() => undefined);
            setSession(null);
            navigate('/sign-in?callbackURL=' + encodeURIComponent(callback));
            return;
        }
        setSession((prev) =>
            prev ? { ...prev, user: { ...prev.user, token: tokens.access, refresh_token: tokens.refresh } } : null,
        );
        navigate(callback);
    };

    useEffect(() => {
        if (started.current) return;
        started.current = true;
        renew();
    }, []);

    useEffect(() => {
        const handleOnline = () => renew();
        window.addEventListener('online', handleOnline);
        return () => window.removeEventListener('online', handleOnline);
    }, [session]);

    return (
        <Box display={'flex'} justifyContent={'center'}>
            <Box
                alignItems={'center'}
                justifyContent={'center'}
                display={'flex'}
                flexDirection={'column'}
                gap={2}
                maxWidth={500}
            >
                <img className="" src={logo} alt="" width={'250px'} />
                {problem ? (
                    <>
                        <Typography variant="h6">Couldn't renew your session</Typography>
                        <Alert severity="warning" sx={{ width: '100%' }}>
                            {problem}
                        </Alert>
                        <Button variant="contained" onClick={() => renew()}>
                            Try again
                        </Button>
                    </>
                ) : (
                    <>
                        <Typography variant="h6">Refreshing session</Typography>
                        <Typography variant="body1" textAlign={'center'}>
                            Please wait while your session is being refreshed.
                        </Typography>
                        <CircularProgress />
                    </>
                )}
            </Box>
        </Box>
    );
};

export default TokenRefreshPage;
