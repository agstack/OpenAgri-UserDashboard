import { useState } from "react";
import { Box, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Stack, Tooltip, Typography } from "@mui/material";
import MoreVertIcon from '@mui/icons-material/MoreVert';
import DeleteIcon from '@mui/icons-material/Delete';

/**
 * Building blocks of the detail page template: a header with the item's name and a "more actions"
 * menu (Delete lives there, away from Save), and a save bar that stays in reach on phones.
 */

interface DetailHeaderProps {
    title: string;
    subtitle?: React.ReactNode;
    /** e.g. "farm": the menu item reads "Delete farm". Leave out onDelete to hide the menu. */
    thing: string;
    onDelete?: () => void;
    canDelete?: boolean;
    busy?: boolean;
}

export const DetailHeader = ({ title, subtitle, thing, onDelete, canDelete = true, busy = false }: DetailHeaderProps) => {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    return (
        <Stack direction="row" alignItems="flex-start" spacing={1}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="h5" component="h2" sx={{ overflowWrap: 'anywhere' }}>{title}</Typography>
                {subtitle && <Typography variant="body2" color="text.secondary">{subtitle}</Typography>}
            </Box>
            {onDelete && (
                <>
                    <Tooltip title="More actions">
                        <IconButton
                            aria-label={`More actions for ${title}`}
                            aria-haspopup="menu"
                            aria-expanded={Boolean(anchor)}
                            onClick={(e) => setAnchor(e.currentTarget)}
                            disabled={busy}
                        >
                            <MoreVertIcon />
                        </IconButton>
                    </Tooltip>
                    <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
                        <MenuItem
                            disabled={!canDelete}
                            onClick={() => { setAnchor(null); onDelete(); }}
                            sx={{ color: 'error.main' }}
                        >
                            <ListItemIcon sx={{ color: 'inherit' }}><DeleteIcon fontSize="small" /></ListItemIcon>
                            <ListItemText>Delete {thing}</ListItemText>
                        </MenuItem>
                    </Menu>
                </>
            )}
        </Stack>
    );
};

/** The page's main buttons; on phones it sticks above the bottom navigation so Save is always in reach. */
export const SaveBar = ({ children }: { children: React.ReactNode }) => (
    <Box
        sx={{
            display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center',
            position: { xs: 'sticky', md: 'static' },
            bottom: { xs: 64, md: 'auto' },
            zIndex: 2,
            py: { xs: 1.5, md: 0 },
            px: { xs: 2, md: 0 },
            mx: { xs: -2, md: 0 },
            bgcolor: { xs: 'background.default', md: 'transparent' },
            borderTop: { xs: 1, md: 0 },
            borderColor: 'divider',
        }}
    >
        {children}
    </Box>
);
