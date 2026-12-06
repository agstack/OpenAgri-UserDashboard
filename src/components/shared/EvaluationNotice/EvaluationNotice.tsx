import { Alert, AlertTitle, Link } from "@mui/material";
import { INSTALLATION_URL } from "@utils/serviceNotice";

/** What this evaluation service is, and where to get OpenAgri for real use. Shown only where VITE_EVALUATION_NOTICE is on. */
const EvaluationNotice = () => (
    <Alert severity="info" variant="outlined" sx={{ width: '100%' }}>
        <AlertTitle sx={{ fontWeight: 600 }}>OpenAgri FMIS: evaluation service</AlertTitle>
        This instance is run by the OpenAgri project for testing and evaluation. It comes with no guarantee of
        availability, and data may be reset or removed without notice, so please don't use it as your only record.
        To use OpenAgri for real farm work, install it on your own server with the{' '}
        <Link href={INSTALLATION_URL} target="_blank" rel="noopener">installation files</Link>.
    </Alert>
);

export default EvaluationNotice;
