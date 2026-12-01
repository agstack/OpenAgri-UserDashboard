import { Box, CircularProgress, Typography } from "@mui/material";
import { safeRedirectPath } from "@utils/safeRedirect";
import { refreshSession } from "@utils/tokenRefresh";

import logo from '/logo-color.png';

import { useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { useSession } from "@contexts/SessionContext";

/**
 * Shown when the access token has expired: renews it with the shared refresh (which keeps a
 * rotated refresh token), then returns to the page the person was on. If the session can't be
 * renewed, it goes to sign-in; while offline it waits and tries again when the connection is back.
 */
const TokenRefreshPage = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { session, setSession } = useSession();
    const callback = safeRedirectPath(searchParams.get("callbackURL"));
    const started = useRef(false);

    const renew = async () => {
        const access = session?.user?.token;
        const refresh = session?.user?.refresh_token;
        const apiUrl = window.env?.VITE_API_URL ? window.env.VITE_API_URL : import.meta.env.VITE_API_URL;
        try {
            const tokens = access ? await refreshSession(apiUrl, { access, refresh }) : null;
            if (!tokens) {
                navigate('/sign-in?callbackURL=' + encodeURIComponent(callback));
                return;
            }
            setSession(prev => prev ? { ...prev, user: { ...prev.user, token: tokens.access, refresh_token: tokens.refresh } } : null);
            navigate(callback);
        } catch {
            // The server could not be reached: stay here; the 'online' listener tries again.
            if (navigator.onLine) navigate('/sign-in?callbackURL=' + encodeURIComponent(callback));
        }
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
        <Box display={"flex"} justifyContent={"center"}>
            <Box alignItems={"center"} justifyContent={"center"} display={"flex"} flexDirection={"column"} gap={2}>
                <img className='' src={logo} alt="" width={"250px"} />
                <Typography variant="h6">Refreshing session</Typography>
                <Typography variant="body1" textAlign={"center"}>
                    Please wait while your session is being refreshed.
                </Typography>
                <CircularProgress />
            </Box>
        </Box>
    )
}

export default TokenRefreshPage;
