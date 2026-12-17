import { Box, Button, IconButton, InputAdornment, Link, TextField, Typography } from '@mui/material';
import { DEMO_ACCOUNT, demoSignInRequested } from '@utils/demoAccount';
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

const USER_MANUAL_URL = '/user-manual.pdf';
const FEEDBACK_URL =
    'https://docs.google.com/forms/d/e/1FAIpQLScltlVkbbhOJ9n8ardZT_TT7LaMH77pGNIBTD_fU5LcjlrD1g/viewform';

const SignInPage = () => {
    const [searchParams] = useSearchParams();

    const [credentials, setCredentials] = useState({ username: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [showErrors, setShowErrors] = useState(false);
    const [demoLinkUsed, setDemoLinkUsed] = useState(false);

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

    /**
     * Enters as the demo account this environment configured, so a reviewer doesn't have to type
     * anything (and cannot mistype it). The fields are filled in as well, so it is clear what was
     * sent and the Sign In button can be used again if it fails.
     */
    const signInAsDemo = async () => {
        if (loading || !DEMO_ACCOUNT) return;
        setShowErrors(false);
        setCredentials({ username: DEMO_ACCOUNT.username, password: DEMO_ACCOUNT.password });
        await fetchData({ body: { username: DEMO_ACCOUNT.username, password: DEMO_ACCOUNT.password } });
    };

    // A one-click link for an invitation or an announcement: /sign-in?demo=1 signs in by itself.
    // Once per visit, so a sign-in that fails is not retried in a loop.
    const demoLink = Boolean(DEMO_ACCOUNT) && demoSignInRequested(searchParams);
    useEffect(() => {
        if (demoLink && !demoLinkUsed) {
            setDemoLinkUsed(true);
            void signInAsDemo();
        }
        // Only the link and whether it was followed: not every new identity of signInAsDemo.
    }, [demoLink, demoLinkUsed]); // eslint-disable-line react-hooks/exhaustive-deps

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
                    {DEMO_ACCOUNT && (
                        <Box sx={{ width: '100%', mb: 2, p: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>
                            <Typography variant="subtitle1">Demo access</Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                A shared account for looking around: you can see everything, but not add, change or
                                delete anything.
                            </Typography>
                            <Button
                                fullWidth
                                variant="outlined"
                                startIcon={<LoginIcon />}
                                loading={loading}
                                loadingPosition="start"
                                onClick={signInAsDemo}
                                sx={{ mt: 2 }}
                            >
                                Enter as a reviewer
                            </Button>
                            <Typography variant="body2" sx={{ mt: 2 }}>
                                Or sign in above as <strong>{DEMO_ACCOUNT.username}</strong> with the password{' '}
                                <strong>{DEMO_ACCOUNT.password}</strong>.
                            </Typography>
                            <Typography variant="body2" sx={{ mt: 2 }}>
                                A user manual is available{' '}
                                <Link href={USER_MANUAL_URL} target="_blank" rel="noopener">
                                    here
                                </Link>
                                .
                            </Typography>
                            <Typography variant="body2" sx={{ mt: 2 }}>
                                Please provide your feedback{' '}
                                <Link href={FEEDBACK_URL} target="_blank" rel="noopener">
                                    here
                                </Link>
                                .
                            </Typography>
                        </Box>
                    )}
                </Box>
            </Box>
        </>
    );
};

export default SignInPage;
