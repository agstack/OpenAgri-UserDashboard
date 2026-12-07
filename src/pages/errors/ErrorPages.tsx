import { Box, Button, Stack, Typography } from '@mui/material';
import { isRouteErrorResponse, useNavigate, useRouteError } from 'react-router';

interface MessageProps {
    title: string;
    text: string;
    detail?: string;
    showReload?: boolean;
}

const ErrorMessage = ({ title, text, detail, showReload }: MessageProps) => {
    const navigate = useNavigate();
    return (
        <Box sx={{ maxWidth: 560, mx: 'auto', py: 8, px: 2 }}>
            <Stack spacing={2}>
                <Typography variant="h4" component="h1">
                    {title}
                </Typography>
                <Typography color="text.secondary">{text}</Typography>
                <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
                    <Button variant="contained" onClick={() => navigate('/')}>
                        Go to the home page
                    </Button>
                    {showReload && (
                        <Button variant="outlined" onClick={() => window.location.reload()}>
                            Reload the page
                        </Button>
                    )}
                </Stack>
                {detail && (
                    <Typography variant="caption" color="text.secondary" sx={{ wordBreak: 'break-word' }}>
                        Details for support: {detail}
                    </Typography>
                )}
            </Stack>
        </Box>
    );
};

/** Shown inside the dashboard for any address that matches no page. */
export const NotFoundPage = () => (
    <ErrorMessage
        title="Page not found"
        text="The address may be mistyped, or the page has moved. Use the menu or go back to the home page."
    />
);

/** Shown instead of a page this account can't use (it isn't in the account's menu either). */
export const NoAccessPage = () => (
    <ErrorMessage
        title="Not available to your account"
        text="Your account doesn't have access to this page. If you need it, ask the person who manages your OpenAgri account."
    />
);

/** Replaces React Router's developer error screen when a page fails to load or crashes. */
export const RouteErrorPage = () => {
    const error = useRouteError();

    if (isRouteErrorResponse(error) && error.status === 404) {
        return <NotFoundPage />;
    }

    const detail = isRouteErrorResponse(error)
        ? `${error.status} ${error.statusText}`
        : error instanceof Error
          ? error.message
          : undefined;

    return (
        <ErrorMessage
            title="Something went wrong"
            text="This page ran into a problem. Reloading usually helps. If it keeps happening, please tell the OpenAgri team what you were doing."
            detail={detail}
            showReload
        />
    );
};
