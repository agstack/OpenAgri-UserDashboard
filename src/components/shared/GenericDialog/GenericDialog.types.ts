export interface GenericDialogProps {
    open: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
    variant: 'empty' | 'yes-no';
    onYes?: () => void;
    onNo?: () => void;
    /** Label of the red confirm button in 'yes-no' dialogs (default "Delete"). */
    confirmLabel?: string;
  }