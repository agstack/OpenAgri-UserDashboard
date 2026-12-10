import { Box, Button, IconButton, InputAdornment, Link, TextField, Typography } from '@mui/material';
import { useState } from 'react';

import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import PersonAddIcon from '@mui/icons-material/PersonAdd';

import logo from '/logo-color.png';
import { useNavigate } from 'react-router-dom';
import useSnackbar from '@hooks/useSnackbar';
import { maxLengthProblem, problemsOf, requiredProblem } from '@utils/formValidation';
import { messageForFailure, messageForStatus, messageFromErrorBody } from '@utils/httpError';
import { getApiUrl } from '@utils/apiUrl';

/** Mirrors the account rules of the sign-up service (Django's user model and password checks). */
const NAME_MAX = 150;
const EMAIL_MAX = 254;
const PASSWORD_MIN = 8;
/** Letters (any alphabet), digits and @ . + - _ only; no spaces. */
const USERNAME_CHARS = /^[\p{L}\p{N}_.@+-]+$/u;
/**
 * The rules of the sign-up service's password checks (AUTH_PASSWORD_VALIDATORS in GateKeeper), shown
 * before anything is typed. Only length and "only digits" can be checked here; the server checks the rest.
 */
const PASSWORD_RULES = `At least ${PASSWORD_MIN} characters, not only numbers, not a common password and not too similar to your username, name or email.`;

type Credentials = {
    username: string;
    email: string;
    password: string;
    confirm_password: string;
    firstName: string;
    lastName: string;
};
type Field = keyof Credentials;
type Problems = Partial<Record<Field, string>>;

/** The sign-up service's field names, mapped to the fields of this form. */
const SERVER_FIELDS: Record<string, Field> = {
    username: 'username',
    email: 'email',
    password: 'password',
    password_confirm: 'confirm_password',
    first_name: 'firstName',
    last_name: 'lastName',
};

/** The server's messages per field, from a refusal such as {errors: {password: ["This password is too common."]}}. */
const serverProblemsOf = (body: unknown): Problems => {
    const errors = body && typeof body === 'object' ? (body as { errors?: unknown }).errors : undefined;
    if (!errors || typeof errors !== 'object' || Array.isArray(errors)) return {};
    const problems: Problems = {};
    for (const [key, value] of Object.entries(errors)) {
        const field = SERVER_FIELDS[key];
        const text = messageFromErrorBody(value);
        if (field && text) problems[field] = text;
    }
    return problems;
};

/**
 * What is wrong with each field, worked out from the current values every time, so a message such as
 * "Passwords don't match." updates when either password changes. "Required." only when showRequired is set.
 */
const signUpProblems = (c: Credentials, showRequired: boolean): Problems => {
    const required = (value: string) => (showRequired ? requiredProblem(value) : undefined);
    const username = c.username.trim();
    const email = c.email.trim();
    return problemsOf<Field>({
        username:
            required(username) ??
            maxLengthProblem(username, NAME_MAX) ??
            (username && !USERNAME_CHARS.test(username)
                ? 'Use only letters, digits and @ . + - _ (no spaces).'
                : undefined),
        firstName: maxLengthProblem(c.firstName, NAME_MAX),
        lastName: maxLengthProblem(c.lastName, NAME_MAX),
        email:
            required(email) ??
            maxLengthProblem(email, EMAIL_MAX) ??
            (email && !/^\S+@\S+\.\S+$/.test(email)
                ? 'Enter a valid email address, e.g. name@example.com.'
                : undefined),
        password:
            (showRequired && c.password === '' ? 'Required.' : undefined) ??
            (c.password && c.password.length < PASSWORD_MIN ? `Use at least ${PASSWORD_MIN} characters.` : undefined) ??
            (c.password && /^\d+$/.test(c.password) ? "Can't be only digits." : undefined),
        confirm_password:
            (showRequired && c.confirm_password === '' ? 'Required.' : undefined) ??
            (c.confirm_password && c.confirm_password !== c.password ? "Passwords don't match." : undefined),
    });
};

const SignUpPage = () => {
    const [credentials, setCredentials] = useState<Credentials>({
        username: '',
        email: '',
        password: '',
        confirm_password: '',
        firstName: '',
        lastName: '',
    });
    const [showErrors, setShowErrors] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    // What the server refused on the last attempt; a field's message goes once that field is changed.
    const [serverProblems, setServerProblems] = useState<Problems>({});

    const errors: Problems = { ...serverProblems, ...signUpProblems(credentials, showErrors) };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setCredentials((prev) => ({ ...prev, [name]: value }));
        setServerProblems((prev) => {
            if (!(name in prev)) return prev;
            const rest = { ...prev };
            delete rest[name as Field];
            return rest;
        });
    };

    const { showSnackbar } = useSnackbar();
    const navigate = useNavigate();

    /**
     * Posts with fetch rather than useFetch: useFetch keeps only a message, and the server's reasons per
     * field (e.g. "This password is too common.") belong under the fields they are about.
     */
    const register = async () => {
        const apiUrl = getApiUrl();
        let res: Response;
        try {
            res = await fetch(`${apiUrl}register/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: credentials.username,
                    email: credentials.email,
                    password: credentials.password,
                    confirm_password: credentials.confirm_password,
                    ...(credentials.firstName && { first_name: credentials.firstName }),
                    ...(credentials.lastName && { last_name: credentials.lastName }),
                }),
            });
        } catch {
            // fetch only rejects when no response arrived (offline, DNS, CORS, server down).
            showSnackbar('error', `Couldn't create the account. ${messageForStatus(0)}`);
            return;
        }
        // Read the body once as text: an error page may be HTML, which is never shown.
        const text = await res.text().catch(() => '');
        let body: unknown = undefined;
        try {
            body = text ? JSON.parse(text) : undefined;
        } catch {
            /* not JSON */
        }

        if (res.ok) {
            const message = (body as { message?: string } | undefined)?.message;
            showSnackbar('success', message ?? 'Account created. Please sign in.');
            setTimeout(() => navigate('/sign-in'), 1000);
            return;
        }
        const fieldProblems = serverProblemsOf(body);
        if (Object.keys(fieldProblems).length) {
            setServerProblems(fieldProblems);
            showSnackbar('error', "Couldn't create the account. Check the highlighted fields.");
        } else {
            showSnackbar(
                'error',
                `Couldn't create the account. ${messageForFailure(res.status, messageFromErrorBody(body), res)}`,
            );
        }
    };

    const handleSubmit = async () => {
        if (loading) return;
        if (Object.keys(signUpProblems(credentials, true)).length) {
            setShowErrors(true);
            showSnackbar('error', 'Check the highlighted fields.');
            return;
        }
        setServerProblems({});
        setLoading(true);
        try {
            await register();
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Box display="flex" justifyContent="center">
                <Box
                    alignItems="center"
                    justifyContent="center"
                    display="flex"
                    flex={1}
                    maxWidth={500}
                    flexDirection="column"
                    gap={2}
                >
                    <img src={logo} alt="" width="200px" />
                    <Typography variant="h6">Sign Up</Typography>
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
                            required
                            error={!!errors.username}
                            helperText={errors.username}
                            variant="outlined"
                        />
                        <TextField
                            fullWidth
                            label="First Name"
                            name="firstName"
                            autoComplete="given-name"
                            value={credentials.firstName}
                            onChange={handleChange}
                            error={!!errors.firstName}
                            helperText={errors.firstName}
                            variant="outlined"
                        />
                        <TextField
                            fullWidth
                            label="Last Name"
                            name="lastName"
                            autoComplete="family-name"
                            value={credentials.lastName}
                            onChange={handleChange}
                            error={!!errors.lastName}
                            helperText={errors.lastName}
                            variant="outlined"
                        />
                        <TextField
                            fullWidth
                            label="Email"
                            name="email"
                            autoComplete="email"
                            type="email"
                            value={credentials.email}
                            onChange={handleChange}
                            required
                            error={!!errors.email}
                            helperText={errors.email}
                            variant="outlined"
                        />
                        <TextField
                            fullWidth
                            label="Password"
                            name="password"
                            autoComplete="new-password"
                            type={showPassword ? 'text' : 'password'}
                            value={credentials.password}
                            onChange={handleChange}
                            required
                            error={!!errors.password}
                            helperText={errors.password ?? PASSWORD_RULES}
                            variant="outlined"
                            slotProps={{
                                input: {
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            <IconButton
                                                aria-label="toggle password visibility"
                                                onClick={() => setShowPassword((show) => !show)}
                                                edge="end"
                                            >
                                                {showPassword ? <VisibilityOff /> : <Visibility />}
                                            </IconButton>
                                        </InputAdornment>
                                    ),
                                },
                            }}
                        />
                        <TextField
                            fullWidth
                            label="Confirm Password"
                            name="confirm_password"
                            autoComplete="new-password"
                            type={showPassword ? 'text' : 'password'}
                            value={credentials.confirm_password}
                            onChange={handleChange}
                            required
                            error={!!errors.confirm_password}
                            helperText={errors.confirm_password}
                            variant="outlined"
                            slotProps={{
                                input: {
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            <IconButton
                                                aria-label="toggle password visibility"
                                                onClick={() => setShowPassword((show) => !show)}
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
                            startIcon={<PersonAddIcon />}
                            loading={loading}
                            loadingPosition="start"
                            type="submit"
                            variant="contained"
                        >
                            Sign Up
                        </Button>
                    </Box>
                    <Box display="flex">
                        <Link textAlign="center" href="/sign-in" underline="none">
                            {'Already have an account? Sign in'}
                        </Link>
                    </Box>
                </Box>
            </Box>
        </>
    );
};

export default SignUpPage;
