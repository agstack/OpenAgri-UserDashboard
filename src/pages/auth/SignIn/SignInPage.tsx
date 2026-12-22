import { Box, Button, IconButton, InputAdornment, Link, TextField, Typography } from '@mui/material';
import { DEMO_SIGN_IN, demoSignInRequested } from '@utils/demoAccount';
import { RECAPTCHA_SITE_KEY, SIGN_IN_ACTION, recaptchaToken, showBadgeWhileOpen } from '@utils/recaptcha';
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
        // Where reCAPTCHA is off this is '' and GateKeeper ignores it.
        await fetchData({ body: { ...credentials, recaptcha: await recaptchaToken(SIGN_IN_ACTION) } });
    };

    /**
     * The demo sign-in: GateKeeper hands out a session on the demo account it was told about, so this
     * page needs no username and no password, and there is nothing in it for anyone to read out.
     */
    const {
        fetchData: fetchDemo,
        loading: demoLoading,
        response: demoResponse,
        error: demoError,
    } = useFetch<{ access: string; refresh: string }>('demo-login/', { method: 'POST', noAuth: true });

    const signInAsDemo = async () => {
        if (loading || demoLoading || !DEMO_SIGN_IN) return;
        setShowErrors(false);
        await fetchDemo();
    };

    // A one-click link for an invitation or an announcement: /sign-in?demo=1 signs in by itself.
    // Once per visit, so a sign-in that fails is not retried in a loop.
    const demoLink = DEMO_SIGN_IN && demoSignInRequested(searchParams);
    useEffect(() => {
        if (demoLink && !demoLinkUsed) {
            setDemoLinkUsed(true);
            void signInAsDemo();
        }
        // Only the link and whether it was followed: not every new identity of signInAsDemo.
    }, [demoLink, demoLinkUsed]); // eslint-disable-line react-hooks/exhaustive-deps

    const { showSnackbar } = useSnackbar();

    // Google's reCAPTCHA badge is shown only while this page is open (see src/utils/recaptcha.ts).
    useEffect(() => showBadgeWhileOpen(), []);

    const { setSession } = useSession();
    const navigate = useNavigate();

    // Either request can bring the tokens: signing in with a password, or the demo button.
    useEffect(() => {
        const tokens = response ?? demoResponse;
        if (tokens) {
            setSession({ user: { token: tokens.access, refresh_token: tokens.refresh } });
            navigate(safeRedirectPath(searchParams.get('callbackURL')));
        }
    }, [response, demoResponse]);

    useEffect(() => {
        const failure = error ?? demoError;
        if (failure) {
            showSnackbar('error', failure?.message.toString() ?? '');
        }
    }, [error, demoError]);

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
                    {RECAPTCHA_SITE_KEY !== '' && (
                        <Typography variant="caption" color="text.secondary" textAlign="center">
                            This site is protected by reCAPTCHA and the Google{' '}
                            <Link href="https://policies.google.com/privacy" target="_blank" rel="noopener">
                                Privacy Policy
                            </Link>{' '}
                            and{' '}
                            <Link href="https://policies.google.com/terms" target="_blank" rel="noopener">
                                Terms of Service
                            </Link>{' '}
                            apply.
                        </Typography>
                    )}
                    {EVALUATION_SERVICE && <EvaluationNotice />}
                    {SIGN_UP_ENABLED && (
                        <Box display={'flex'}>
                            <Link textAlign={'center'} href="/sign-up" underline="none">
                                {"Don't have an account yet? Register for free"}
                            </Link>
                        </Box>
                    )}
                    {DEMO_SIGN_IN && (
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
                                loading={demoLoading}
                                loadingPosition="start"
                                onClick={signInAsDemo}
                                sx={{ mt: 2 }}
                            >
                                Enter as a reviewer
                            </Button>
                        </Box>
                    )}
                </Box>
            </Box>
        </>
    );
};

export default SignInPage;
