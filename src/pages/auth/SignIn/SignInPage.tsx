import { Box, Button, IconButton, InputAdornment, Link, TextField, Typography } from '@mui/material';
import { safeRedirectPath } from '@utils/safeRedirect';
import { SIGN_UP_ENABLED } from '@utils/signUp';
import { EVALUATION_SERVICE } from '@utils/serviceNotice';
import EvaluationNotice from '@components/shared/EvaluationNotice/EvaluationNotice';
import { useEffect, useState } from 'react';

import LoginIcon from '@mui/icons-material/Login';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';

import logo from '/logo-color.png';

import { useNavigate, useSearchParams } from 'react-router-dom';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { useSession } from '@contexts/SessionContext';
import { requiredProblem } from '@utils/formValidation';

import { Accordion, AccordionDetails, AccordionSummary } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

const USER_MANUAL_URL = '/user-manual.pdf';
/** A public demo account, set per environment in the runtime settings. The "Demo access" box (with the
 * user manual and feedback links) is shown only where both are set. */
const DEMO_USERNAME = String(window.env?.VITE_DEMO_USERNAME || import.meta.env.VITE_DEMO_USERNAME || '').trim();
const DEMO_PASSWORD = String(window.env?.VITE_DEMO_PASSWORD || import.meta.env.VITE_DEMO_PASSWORD || '');
const HAS_DEMO = DEMO_USERNAME !== '' && DEMO_PASSWORD !== '';
const FEEDBACK_URL =
    'https://docs.google.com/forms/d/e/1FAIpQLScltlVkbbhOJ9n8ardZT_TT7LaMH77pGNIBTD_fU5LcjlrD1g/viewform';

const SignInPage = () => {
    const [searchParams] = useSearchParams();

    const [credentials, setCredentials] = useState({ username: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [showErrors, setShowErrors] = useState(false);

    // Only checks that both are filled in; whether they are right is up to the server.
    // A password made only of spaces is still a password, so it isn't trimmed.
    const usernameProblem = showErrors ? requiredProblem(credentials.username, 'Enter your username.') : undefined;
    const passwordProblem = showErrors && credentials.password === '' ? 'Enter your password.' : undefined;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setCredentials((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleClickShowPassword = () => setShowPassword((show) => !show);

    const handleMouseDownPassword = (event: React.MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
    };

    const handleMouseUpPassword = (event: React.MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
    };

    const { fetchData, loading, response, error } = useFetch<{ access: string; refresh: string }>('login/', {
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        method: 'POST',
        body: {
            ...credentials,
        },
        // Without a token left from an earlier visit, so a wrong password reads as one.
        noAuth: true,
    });

    const handleSubmit = async () => {
        if (loading) return;
        if (!credentials.username.trim() || credentials.password === '') {
            setShowErrors(true);
            return;
        }
        await fetchData();
    };

    const { showSnackbar } = useSnackbar();

    const { setSession } = useSession();
    const navigate = useNavigate();

    useEffect(() => {
        if (response) {
            setSession({ user: { token: response.access, refresh_token: response.refresh } });
            navigate(safeRedirectPath(searchParams.get('callbackURL')));
        }
    }, [response]);

    useEffect(() => {
        if (error) {
            showSnackbar('error', error?.message.toString() ?? '');
        }
    }, [error]);

    return (
        <>
            <Box justifyContent={'center'} display={'flex'}>
                <Box
                    alignItems={'center'}
                    justifyContent={'center'}
                    display={'flex'}
                    flex={1}
                    maxWidth={500}
                    flexDirection={'column'}
                    gap={2}
                >
                    <img className="" src={logo} alt="" width={'200px'} />
                    <Typography variant="h6">Sign In</Typography>
                    {/* A real form: Enter in any field submits, and password managers recognise it. */}
                    <Box
                        component="form"
                        noValidate
                        onSubmit={(e: React.FormEvent) => {
                            e.preventDefault();
                            handleSubmit();
                        }}
                        sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}
                    >
                        <TextField
                            fullWidth
                            label="Username"
                            name="username"
                            autoComplete="username"
                            value={credentials.username}
                            onChange={handleChange}
                            variant="outlined"
                            required
                            error={!!usernameProblem}
                            helperText={usernameProblem}
                        />
                        <TextField
                            fullWidth
                            label="Password"
                            name="password"
                            autoComplete="current-password"
                            type={showPassword ? 'text' : 'password'}
                            value={credentials.password}
                            onChange={handleChange}
                            variant="outlined"
                            required
                            error={!!passwordProblem}
                            helperText={passwordProblem}
                            slotProps={{
                                input: {
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            <IconButton
                                                aria-label={showPassword ? 'hide the password' : 'display the password'}
                                                onClick={handleClickShowPassword}
                                                onMouseDown={handleMouseDownPassword}
                                                onMouseUp={handleMouseUpPassword}
                                                edge="end"
                                            >
                                                {showPassword ? <VisibilityOff /> : <Visibility />}
                                            </IconButton>
                                        </InputAdornment>
                                    ),
                                },
                            }}
                        />
                        <Button
                            fullWidth
                            startIcon={<LoginIcon />}
                            loading={loading}
                            loadingPosition="start"
                            type="submit"
                            variant="contained"
                        >
                            Sign In
                        </Button>
                    </Box>
                    {EVALUATION_SERVICE && <EvaluationNotice />}
                    {SIGN_UP_ENABLED && (
                        <Box display={'flex'}>
                            <Link textAlign={'center'} href="/sign-up" underline="none">
                                {"Don't have an account yet? Register for free"}
                            </Link>
                        </Box>
                    )}
                    {HAS_DEMO && (
                        <Box sx={{ marginBottom: 2 }}>
                            <Accordion>
                                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                                    <Typography component="span">Demo access</Typography>
                                </AccordionSummary>
                                <AccordionDetails>
                                    <Typography>
                                        Username: <strong>{DEMO_USERNAME}</strong>
                                        <br />
                                        Password: <strong>{DEMO_PASSWORD}</strong>
                                    </Typography>
                                    <Typography sx={{ mt: 2 }}>
                                        A user manual is available{' '}
                                        <Link href={USER_MANUAL_URL} target="_blank" rel="noopener">
                                            here
                                        </Link>
                                        .
                                    </Typography>
                                    <Typography sx={{ mt: 2 }}>
                                        Please provide your feedback{' '}
                                        <Link href={FEEDBACK_URL} target="_blank" rel="noopener">
                                            here
                                        </Link>
                                        .
                                    </Typography>
                                </AccordionDetails>
                            </Accordion>
                        </Box>
                    )}
                </Box>
            </Box>
        </>
    );
};

export default SignInPage;
