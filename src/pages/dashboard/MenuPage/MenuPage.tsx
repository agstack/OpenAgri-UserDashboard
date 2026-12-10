import { Card, List, ListItemButton, ListItemIcon, ListItemText, ListSubheader, Stack } from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { useEffect } from 'react';
import { DashboardContextType } from '@layouts/dashboard';
import { useSession } from '@contexts/SessionContext';
import { MenuEntry, pathOf, visibleMenu } from '@navigation';

/** The whole menu as large touch targets, opened from "More" in the phone bottom bar. */
const MenuPage = () => {
    const { session } = useSession();
    const navigate = useNavigate();
    const menu = visibleMenu(session);
    const { setPageTitle } = useOutletContext<DashboardContextType>();

    useEffect(() => {
        setPageTitle('Menu');
        return () => setPageTitle(undefined);
    }, [setPageTitle]);

    const row = (entry: MenuEntry, parent?: MenuEntry) => (
        <ListItemButton
            key={pathOf(entry, parent)}
            onClick={() => navigate(pathOf(entry, parent))}
            sx={{ minHeight: 56 }}
        >
            <ListItemIcon>{entry.icon}</ListItemIcon>
            <ListItemText primary={entry.title} />
            <ChevronRightIcon color="action" />
        </ListItemButton>
    );

    return (
        <Stack spacing={2}>
            <Card>
                <List disablePadding>{menu.filter((entry) => !entry.children).map((entry) => row(entry))}</List>
            </Card>
            {menu
                .filter((entry) => entry.children)
                .map((group) => (
                    <Card key={group.title}>
                        <List
                            disablePadding
                            subheader={
                                <ListSubheader sx={{ fontWeight: 600, lineHeight: '44px' }}>
                                    {group.title}
                                </ListSubheader>
                            }
                        >
                            {group.children!.map((child) => row(child, group))}
                        </List>
                    </Card>
                ))}
        </Stack>
    );
};

export default MenuPage;
