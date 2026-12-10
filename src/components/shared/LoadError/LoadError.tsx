import { Alert, AlertTitle, Button } from '@mui/material';
import { HttpError } from '@utils/httpError';

interface LoadErrorProps {
    /** What failed to load, in plain words, e.g. "the parcel list". */
    what: string;
    error?: Error | null;
    onRetry?: () => void;
}

/** A service that gave no answer or a server error: the notices (bell) carry the reason, so the card stays short. */
const serviceProblem = (error?: Error | null): boolean =>
    error instanceof HttpError && (error.status === 0 || error.status >= 500);

/** Inline error for data that failed to load, with the reason and a retry button. */
const LoadError = ({ what, error, onRetry }: LoadErrorProps) => (
    <Alert
        severity="error"
        sx={{ mb: 2 }}
        action={
            onRetry && (
                <Button color="inherit" size="small" onClick={onRetry}>
                    Try again
                </Button>
            )
        }
    >
        <AlertTitle>Couldn't load {what}</AlertTitle>
        {serviceProblem(error)
            ? 'The service is not available right now. The bell at the top of the page has more.'
            : error?.message}
    </Alert>
);

export default LoadError;
