import { BottomNavigation, BottomNavigationAction, Paper } from '@mui/material';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSession } from '@contexts/SessionContext';
import { bottomTabs } from '@navigation';

/** Thumb-reach navigation on phones; hidden from tablet width up, where the sidebar is used. */
const MobileBottomNav = () => {
    const { session } = useSession();
    const navigate = useNavigate();
    const { pathname } = useLocation();

    const tabs = bottomTabs(session);
    const active = tabs.findIndex((tab) =>
        tab.match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)),
    );

    return (
        <Paper
            component="nav"
            aria-label="Main sections"
            sx={{
                display: { xs: 'block', md: 'none' },
                position: 'fixed',
                left: 0,
                right: 0,
                bottom: 0,
                zIndex: (theme) => theme.zIndex.appBar,
                borderRadius: 0,
                borderTop: 1,
                borderColor: 'divider',
                pb: 'env(safe-area-inset-bottom, 0px)',
            }}
        >
            <BottomNavigation
                showLabels
                value={active === -1 ? false : active}
                onChange={(_, index: number) => navigate(tabs[index].path)}
                sx={{ height: 64 }}
            >
                {tabs.map((tab) => (
                    <BottomNavigationAction
                        key={tab.path}
                        label={tab.label}
                        icon={tab.icon}
                        data-tour={`tab:${tab.label}`}
                        sx={{ minWidth: 0, px: 0.5 }}
                    />
                ))}
            </BottomNavigation>
        </Paper>
    );
};

export default MobileBottomNav;
