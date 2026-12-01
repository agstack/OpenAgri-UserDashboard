import { NotificationType, useNotify } from '@contexts/NotificationContext';

interface SnackbarState {
    type: NotificationType;
    message: string;
    open: boolean;
}

// Kept for the pages that still render their own <GenericSnackbar>: it stays closed,
// because messages are now shown once, app-wide, by NotificationProvider.
const CLOSED: SnackbarState = { open: false, type: 'info', message: '' };
const noop = () => { };

const useSnackbar = () => {
    const notify = useNotify();

    const showSnackbar = (type: NotificationType, message: string) => {
        notify(type, message);
    };

    return { snackbarState: CLOSED, showSnackbar, closeSnackbar: noop };
};

export default useSnackbar;
