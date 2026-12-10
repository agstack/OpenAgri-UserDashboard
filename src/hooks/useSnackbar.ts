import { NotificationType, useNotify } from '@contexts/NotificationContext';

const useSnackbar = () => {
    const notify = useNotify();

    const showSnackbar = (type: NotificationType, message: string) => {
        notify(type, message);
    };

    return { showSnackbar };
};

export default useSnackbar;
