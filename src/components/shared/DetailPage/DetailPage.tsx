import { useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import GenericDialog from '@components/shared/GenericDialog/GenericDialog';
import DeleteWarning from '@components/shared/GenericDialog/DeleteWarning';

/**
 * Building blocks of the detail page template: a header with the item's name, a save bar that
 * stays in reach on phones, and a Delete section at the very bottom, away from Save.
 */

interface DetailHeaderProps {
    title: string;
    subtitle?: React.ReactNode;
}

export const DetailHeader = ({ title, subtitle }: DetailHeaderProps) => (
    <Box sx={{ minWidth: 0 }}>
        <Typography variant="h5" component="h2" sx={{ overflowWrap: 'anywhere' }}>
            {title}
        </Typography>
        {subtitle && (
            <Typography variant="body2" color="text.secondary">
                {subtitle}
            </Typography>
        )}
    </Box>
);

interface DeleteSectionProps {
    /** e.g. "parcel": the button reads "Delete parcel". */
    thing: string;
    /** The item's name, for the confirmation's title. */
    name?: string;
    /** What else gets deleted or changed; "This can't be undone." is always added. */
    consequence?: React.ReactNode;
    onConfirm: () => void;
    canDelete?: boolean;
    busy?: boolean;
}

/**
 * The last thing on a detail page: a red outlined button, below a divider and apart from Save,
 * that asks for confirmation and says what else the delete takes with it.
 */
export const DeleteSection = ({
    thing,
    name,
    consequence,
    onConfirm,
    canDelete = true,
    busy = false,
}: DeleteSectionProps) => {
    const [open, setOpen] = useState(false);
    return (
        <Box sx={{ mt: 2, pt: 3, borderTop: 1, borderColor: 'divider' }}>
            <Button
                variant="outlined"
                color="error"
                startIcon={<DeleteIcon />}
                loading={busy}
                loadingPosition="start"
                disabled={!canDelete}
                onClick={() => setOpen(true)}
            >
                Delete {thing}
            </Button>
            <GenericDialog
                open={open}
                onClose={() => setOpen(false)}
                variant="yes-no"
                title={name ? `Delete ${thing} "${name}"?` : `Delete this ${thing}?`}
                confirmLabel={`Delete ${thing}`}
                onYes={onConfirm}
            >
                <DeleteWarning consequence={consequence} />
            </GenericDialog>
        </Box>
    );
};

/** The page's main buttons; on phones it sticks above the bottom navigation so Save is always in reach. */
export const SaveBar = ({ children }: { children: React.ReactNode }) => (
    <Box
        sx={{
            display: 'flex',
            gap: 2,
            flexWrap: 'wrap',
            alignItems: 'center',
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
