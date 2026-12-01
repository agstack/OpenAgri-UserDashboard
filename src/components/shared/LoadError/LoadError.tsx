import { Alert, AlertTitle, Button } from "@mui/material";

interface LoadErrorProps {
    /** What failed to load, in plain words, e.g. "the parcel list". */
    what: string;
    error?: Error | null;
    onRetry?: () => void;
}

/** Inline error for data that failed to load, with the reason and a retry button. */
const LoadError = ({ what, error, onRetry }: LoadErrorProps) => (
    <Alert
        severity="error"
        sx={{ mb: 2 }}
        action={onRetry && (
            <Button color="inherit" size="small" onClick={onRetry}>
                Try again
            </Button>
        )}
    >
        <AlertTitle>Couldn't load {what}</AlertTitle>
        {error?.message}
    </Alert>
);

export default LoadError;
