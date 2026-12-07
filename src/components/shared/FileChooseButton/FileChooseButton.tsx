import { useRef } from 'react';
import { Button } from '@mui/material';
import FileUploadIcon from '@mui/icons-material/FileUpload';

interface FileChooseButtonProps {
    accept: string;
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
    label?: string;
    disabled?: boolean;
}

/**
 * Opens the browser's file picker. A real button (reachable with Tab, opened with Enter or Space)
 * in front of a hidden file input, instead of a label styled as a button.
 */
const FileChooseButton = ({ accept, onChange, label = 'Choose file', disabled }: FileChooseButtonProps) => {
    const input = useRef<HTMLInputElement>(null);
    return (
        <>
            <Button
                variant="contained"
                startIcon={<FileUploadIcon />}
                onClick={() => input.current?.click()}
                disabled={disabled}
            >
                {label}
            </Button>
            <input
                ref={input}
                type="file"
                accept={accept}
                hidden
                onChange={(event) => {
                    onChange(event);
                    // Let the same file be chosen again after a fix.
                    event.target.value = '';
                }}
            />
        </>
    );
};

export default FileChooseButton;
