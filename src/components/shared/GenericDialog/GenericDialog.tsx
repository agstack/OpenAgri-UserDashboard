import { Button, Dialog, DialogActions, DialogContent, DialogTitle, useMediaQuery, useTheme } from '@mui/material';
import { Fragment, isValidElement } from 'react';
import { GenericDialogProps } from './GenericDialog.types';

const GenericDialog: React.FC<GenericDialogProps> = ({
    open,
    onClose,
    title,
    children,
    variant,
    onYes,
    onNo,
    confirmLabel,
}) => {
    const theme = useTheme();
    // Full screen on phones, so long forms inside dialogs stay usable.
    const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));

    const handleYes = () => {
        if (onYes) onYes();
        onClose();
    };

    const handleNo = () => {
        if (onNo) onNo();
        onClose();
    };

    // 'yes-no' is used for delete confirmations: focus starts on Cancel, and the
    // destructive action is red and says what it does.
    const isConfirm = variant === 'yes-no';

    return (
        <Dialog
            open={open}
            onClose={onClose}
            aria-labelledby="generic-dialog-title"
            fullScreen={fullScreen && !isConfirm}
            maxWidth="md"
        >
            <DialogTitle id="generic-dialog-title">{title}</DialogTitle>
            <DialogContent>{isConfirm && !hasContent(children) ? "This can't be undone." : children}</DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
                {isConfirm && (
                    <>
                        <Button onClick={handleNo} autoFocus>
                            Cancel
                        </Button>
                        <Button onClick={handleYes} color="error" variant="contained">
                            {confirmLabel ?? 'Delete'}
                        </Button>
                    </>
                )}
                {variant === 'empty' && <Button onClick={onClose}>Close</Button>}
            </DialogActions>
        </Dialog>
    );
};

/** True when the dialog was given something to show (callers often pass an empty fragment). */
const hasContent = (children: React.ReactNode): boolean => {
    if (children === null || children === undefined || children === false || children === '') return false;
    if (
        isValidElement<{ children?: React.ReactNode }>(children) &&
        children.type === Fragment &&
        !children.props.children
    )
        return false;
    return true;
};

export default GenericDialog;
