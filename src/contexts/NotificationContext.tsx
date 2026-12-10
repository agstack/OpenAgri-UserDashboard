import { Alert, Snackbar } from '@mui/material';
import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { rememberError } from '@utils/feedbackContext';

export type NotificationType = 'success' | 'error' | 'info' | 'warning';

interface Notification {
    id: number;
    type: NotificationType;
    message: string;
}

type Notify = (type: NotificationType, message: string) => void;

const NotificationContext = createContext<Notify | null>(null);

/**
 * One message area for the whole app. Messages survive page changes
 * (e.g. "Activity added." after returning to the calendar) and never stack up.
 */
export const NotificationProvider = ({ children }: { children: ReactNode }) => {
    const [current, setCurrent] = useState<Notification | null>(null);
    const [open, setOpen] = useState(false);

    const notify = useCallback<Notify>((type, message) => {
        let finalType = type;
        let finalMessage = message?.trim();
        if (type === 'error' && !navigator.onLine) {
            finalType = 'warning';
            finalMessage = 'No internet connection. Showing saved data where available.';
        }
        if (!finalMessage) finalMessage = finalType === 'error' ? 'Something went wrong. Please try again.' : '';
        if (!finalMessage) return;
        if (finalType === 'error') rememberError(finalMessage);
        setCurrent({ id: Date.now(), type: finalType, message: finalMessage });
        setOpen(true);
    }, []);

    const handleClose = (_event?: unknown, reason?: string) => {
        if (reason === 'clickaway') return;
        setOpen(false);
    };

    const value = useMemo(() => notify, [notify]);

    return (
        <NotificationContext.Provider value={value}>
            {children}
            <Snackbar
                key={current?.id}
                open={open}
                // Errors stay a little longer so there is time to read the reason.
                autoHideDuration={current?.type === 'error' ? 8000 : 5000}
                onClose={handleClose}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                <Alert
                    onClose={handleClose}
                    severity={current?.type ?? 'info'}
                    variant="filled"
                    sx={{ width: '100%', alignItems: 'center' }}
                >
                    {current?.message}
                </Alert>
            </Snackbar>
        </NotificationContext.Provider>
    );
};

export const useNotify = (): Notify => {
    const notify = useContext(NotificationContext);
    if (!notify) throw new Error('useNotify must be used inside NotificationProvider');
    return notify;
};
