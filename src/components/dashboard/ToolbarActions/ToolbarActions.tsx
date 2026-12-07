import {
    Box,
    Chip,
    Divider,
    IconButton,
    ListItemIcon,
    ListItemText,
    MenuItem,
    MenuList,
    Paper,
    Popover,
    Stack,
    Tooltip,
    Typography,
    useTheme,
} from '@mui/material';
import { useCallback, useEffect, useState } from 'react';

import PersonIcon from '@mui/icons-material/Person';
import LogoutIcon from '@mui/icons-material/Logout';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import HelpCenterOutlinedIcon from '@mui/icons-material/HelpCenterOutlined';
import { useNavigate } from 'react-router-dom';
import { useSession } from '@contexts/SessionContext';
import useFetch from '@hooks/useFetch';
import { clearUserCaches } from '@utils/pwaCache';
import OfflineChip from '@components/shared/OfflineChip/OfflineChip';
import PrepareOfflineButton from '@components/dashboard/PrepareOffline/PrepareOfflineButton';
import PrepareOfflineModal from '@components/dashboard/PrepareOffline/PrepareOfflineModal';
import DownloadForOfflineIcon from '@mui/icons-material/DownloadForOffline';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import { ParcelPickerButton } from '@components/dashboard/ParcelPicker/ParcelPicker';
import NoticesButton from '@components/dashboard/Notices/NoticesButton';
import { useGuidedTour } from '@contexts/GuidedTourContext';
import { ThemeSwitcher } from '@toolpad/core/DashboardLayout';
import { useLocalStorageState } from '@toolpad/core/useLocalStorageState';

// Where Toolpad's AppProvider keeps the chosen mode ("system" until the switch is used); setting it here
// switches the app like Toolpad's own switch does.
const MODE_STORAGE_KEY = 'toolpad-mode';

const ToolbarActions = () => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [menuAnchorEl, setMenuAnchorEl] = useState<HTMLElement | null>(null);
    const [offlineOpen, setOfflineOpen] = useState(false);

    const toggleMenu = useCallback(
        (event: React.MouseEvent<HTMLElement>) => {
            setMenuAnchorEl(isMenuOpen ? null : event.currentTarget);
            setIsMenuOpen((previousIsMenuOpen) => !previousIsMenuOpen);
        },
        [isMenuOpen],
    );

    const { session, setSession } = useSession();
    const navigate = useNavigate();
    const { startTour } = useGuidedTour();
    const [, setMode] = useLocalStorageState(MODE_STORAGE_KEY, 'system');
    const isDark = useTheme().palette.mode === 'dark';

    const { fetchData, response, error } = useFetch<{ success: string }>('logout/', {
        method: 'POST',
        body: { refresh: session?.user.refresh_token },
    });

    useEffect(() => {
        if (response || error) {
            clearUserCaches().finally(() => {
                setSession(null);
                navigate('/');
            });
        }
    }, [response, error]);

    const handleSignOut = () => {
        fetchData();
    };

    const profile = session?.profile;
    const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ');

    return (
        <Stack direction="row" alignItems="center" spacing={{ xs: 0.5, sm: 1 }}>
            <ParcelPickerButton />
            <OfflineChip />
            {/* On phones the header has room for one row only; this moves into the account menu. */}
            <Box data-tour="offline" sx={{ display: { xs: 'none', sm: 'block' } }}>
                <PrepareOfflineButton />
            </Box>
            <NoticesButton />
            {/* Light or dark mode: follows the device until used, then remembered in this browser. On phones
                the header has room for one row only, so the switch moves into the account menu. */}
            <Box
                data-tour="theme"
                sx={{ display: { xs: 'none', sm: 'block' }, '& .MuiIconButton-root': { color: 'action.active' } }}
            >
                <ThemeSwitcher />
            </Box>
            <Tooltip title="Account" enterDelay={500}>
                <IconButton type="button" aria-label="Account and sign out" onClick={toggleMenu} data-tour="account">
                    <PersonIcon />
                </IconButton>
            </Tooltip>
            <Popover
                open={isMenuOpen}
                anchorEl={menuAnchorEl}
                onClose={toggleMenu}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                disableAutoFocus
            >
                <Paper sx={{ width: 260, maxWidth: '100%' }}>
                    {(fullName || profile?.username) && (
                        <Box sx={{ px: 2, pt: 2, pb: 1 }}>
                            <Typography variant="body2" color="text.secondary">
                                Signed in as
                            </Typography>
                            <Typography variant="subtitle1" sx={{ wordBreak: 'break-word' }}>
                                {fullName || profile?.username}
                            </Typography>
                            {fullName && profile?.username && (
                                <Typography variant="body2" color="text.secondary" sx={{ wordBreak: 'break-word' }}>
                                    {profile.username}
                                </Typography>
                            )}
                            {profile?.is_read_only && <Chip size="small" label="View-only account" sx={{ mt: 1 }} />}
                        </Box>
                    )}
                    {(fullName || profile?.username) && <Divider />}
                    <MenuList>
                        <MenuItem
                            disabled={!navigator.onLine}
                            onClick={(event) => {
                                toggleMenu(event);
                                setOfflineOpen(true);
                            }}
                        >
                            <ListItemIcon>
                                <DownloadForOfflineIcon fontSize="small" />
                            </ListItemIcon>
                            <ListItemText>Prepare for offline use</ListItemText>
                        </MenuItem>
                        <MenuItem
                            sx={{ display: { xs: 'flex', sm: 'none' } }}
                            onClick={(event) => {
                                toggleMenu(event);
                                setMode(isDark ? 'light' : 'dark');
                            }}
                        >
                            <ListItemIcon>
                                {isDark ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
                            </ListItemIcon>
                            <ListItemText>{isDark ? 'Light mode' : 'Dark mode'}</ListItemText>
                        </MenuItem>
                        <MenuItem
                            onClick={(event) => {
                                toggleMenu(event);
                                navigate('/help');
                            }}
                        >
                            <ListItemIcon>
                                <HelpCenterOutlinedIcon fontSize="small" />
                            </ListItemIcon>
                            <ListItemText>Help</ListItemText>
                        </MenuItem>
                        <MenuItem
                            onClick={(event) => {
                                toggleMenu(event);
                                startTour();
                            }}
                        >
                            <ListItemIcon>
                                <HelpOutlineIcon fontSize="small" />
                            </ListItemIcon>
                            <ListItemText>Take the tour</ListItemText>
                        </MenuItem>
                        <MenuItem onClick={handleSignOut}>
                            <ListItemIcon>
                                <LogoutIcon fontSize="small" />
                            </ListItemIcon>
                            <ListItemText>Sign out</ListItemText>
                        </MenuItem>
                    </MenuList>
                </Paper>
            </Popover>
            <PrepareOfflineModal open={offlineOpen} onClose={() => setOfflineOpen(false)} />
        </Stack>
    );
};

export default ToolbarActions;
