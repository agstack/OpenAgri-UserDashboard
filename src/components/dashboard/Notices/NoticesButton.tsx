import {
    Badge,
    Box,
    Button,
    Divider,
    IconButton,
    List,
    ListItem,
    ListItemIcon,
    ListItemText,
    Paper,
    Popover,
    Tooltip,
    Typography,
} from '@mui/material';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import NotificationsIcon from '@mui/icons-material/Notifications';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import SystemUpdateAltIcon from '@mui/icons-material/SystemUpdateAlt';
import CloudOffIcon from '@mui/icons-material/CloudOff';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import TipsAndUpdatesOutlinedIcon from '@mui/icons-material/TipsAndUpdatesOutlined';
import CloseIcon from '@mui/icons-material/Close';
import { ReactNode, useEffect, useState } from 'react';
import { useSession } from '@contexts/SessionContext';
import {
    dismissNotice,
    markAllRead,
    Notice,
    NoticeKind,
    publishNotice,
    publishSetupHint,
    removeNotice,
    useNotices,
    watchConnection,
} from '@utils/notices';
import { mapboxToken } from '@utils/mapBackground';
import useFetch from '@hooks/useFetch';
import { InstallationVersions, updateNotice, versionsRequest } from '@utils/versions';

/** The id of the update notice shown in this tab, so it can be replaced when the versions change. */
const UPDATE_NOTICE_KEY = 'oa:update-notice-id';

const ICONS: Record<NoticeKind, ReactNode> = {
    problem: <ErrorOutlineIcon color="error" fontSize="small" />,
    hint: <TipsAndUpdatesOutlinedIcon color="warning" fontSize="small" />,
    update: <SystemUpdateAltIcon color="info" fontSize="small" />,
    offline: <CloudOffIcon color="warning" fontSize="small" />,
    info: <InfoOutlinedIcon color="info" fontSize="small" />,
};

const when = (at: number): string => {
    const seconds = Math.round((Date.now() - at) / 1000);
    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.round(seconds / 60)} min ago`;
    return new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

/** The bell in the top bar: a count of unread notices, and the list of them. */
const NoticesButton = () => {
    const notices = useNotices();
    const { session } = useSession();
    const isAdmin = !!session?.profile?.is_platform_admin;
    const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

    useEffect(() => watchConnection(), []);

    // Platform admins: a notice when a newer version of a part of the installation is available (read-only; once
    // per page load, the GateKeeper keeps GitHub's answer for 6 hours). An older GateKeeper (404) says nothing.
    const versions = useFetch<InstallationVersions>(versionsRequest());
    useEffect(() => {
        if (isAdmin) versions.fetchData();
    }, [isAdmin]);
    useEffect(() => {
        if (!versions.response) return;
        const notice = updateNotice(versions.response);
        const previous = sessionStorage.getItem(UPDATE_NOTICE_KEY);
        if (previous && previous !== notice?.id) removeNotice(previous);
        if (notice) {
            publishNotice({ ...notice, kind: 'update' });
            sessionStorage.setItem(UPDATE_NOTICE_KEY, notice.id);
        } else {
            sessionStorage.removeItem(UPDATE_NOTICE_KEY);
        }
    }, [versions.response]);

    // Optional settings the person running the installation may want: hints for platform admins only.
    useEffect(() => {
        if (!isAdmin) return;
        if (!mapboxToken()) {
            publishSetupHint(
                'mapbox',
                'Satellite pictures are off',
                'No Mapbox token is set, so parcel maps show the street map only. Good to have, not needed: add a free ' +
                    'public token from mapbox.com under Settings, Installation, and people can switch to satellite ' +
                    'pictures of their parcels.',
            );
        }
    }, [isAdmin]);

    const unread = notices.filter((n) => !n.read).length;
    const open = (event: React.MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget);
        markAllRead();
    };

    const renderNotice = (notice: Notice) => (
        <ListItem
            key={notice.id}
            alignItems="flex-start"
            secondaryAction={
                <IconButton
                    size="small"
                    edge="end"
                    aria-label={`Dismiss: ${notice.title}`}
                    onClick={() => dismissNotice(notice.id)}
                >
                    <CloseIcon fontSize="small" />
                </IconButton>
            }
        >
            <ListItemIcon sx={{ minWidth: 34, mt: 0.5 }}>{ICONS[notice.kind]}</ListItemIcon>
            <ListItemText
                primary={notice.title}
                secondaryTypographyProps={{ component: 'div' }}
                secondary={
                    <>
                        {notice.text && (
                            <Typography variant="body2" component="div">
                                {notice.text}
                            </Typography>
                        )}
                        {isAdmin && notice.detail && (
                            <Typography
                                variant="caption"
                                component="div"
                                color="text.secondary"
                                sx={{ mt: 0.5, overflowWrap: 'anywhere' }}
                            >
                                {notice.detail}
                            </Typography>
                        )}
                        <Typography variant="caption" component="div" color="text.secondary" sx={{ mt: 0.5 }}>
                            {when(notice.at)}
                        </Typography>
                        {notice.action && (
                            <Button size="small" sx={{ mt: 0.5, ml: -0.5 }} onClick={notice.action.run}>
                                {notice.action.label}
                            </Button>
                        )}
                    </>
                }
            />
        </ListItem>
    );

    return (
        <>
            <Tooltip title="Notices" enterDelay={500}>
                <IconButton
                    type="button"
                    aria-label={unread ? `Notices, ${unread} unread` : 'Notices'}
                    onClick={open}
                    data-tour="notices"
                >
                    <Badge badgeContent={unread} color="error" max={9}>
                        {notices.length ? <NotificationsIcon /> : <NotificationsNoneIcon />}
                    </Badge>
                </IconButton>
            </Tooltip>
            <Popover
                open={!!anchorEl}
                anchorEl={anchorEl}
                onClose={() => setAnchorEl(null)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
                <Paper sx={{ width: 380, maxWidth: 'calc(100vw - 16px)' }}>
                    <Box sx={{ px: 2, pt: 1.5, pb: 1 }}>
                        <Typography variant="subtitle1" component="h2">
                            Notices
                        </Typography>
                    </Box>
                    <Divider />
                    {notices.length === 0 ? (
                        <Typography sx={{ p: 2 }} color="text.secondary">
                            No notices.
                        </Typography>
                    ) : (
                        <List dense sx={{ maxHeight: '60vh', overflowY: 'auto', pr: 1 }}>
                            {notices.map(renderNotice)}
                        </List>
                    )}
                </Paper>
            </Popover>
        </>
    );
};

export default NoticesButton;
