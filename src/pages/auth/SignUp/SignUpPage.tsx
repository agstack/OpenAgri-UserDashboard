import { Box, Button, IconButton, InputAdornment, Link, TextField, Typography } from "@mui/material";
import { useEffect, useState } from "react";

import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import PersonAddIcon from "@mui/icons-material/PersonAdd";

import logo from "/logo-color.png";
import { useNavigate } from "react-router-dom";
import useFetch from "@hooks/useFetch";
import useSnackbar from "@hooks/useSnackbar";
import GenericSnackbar from "@components/shared/GenericSnackbar/GenericSnackbar";
import { failureMessage, maxLengthProblem, problemsOf, requiredProblem } from "@utils/formValidation";

/** Mirrors the account rules of the sign-up service (Django's user model and password checks). */
const NAME_MAX = 150;
const EMAIL_MAX = 254;
const PASSWORD_MIN = 8;
/** Letters (any alphabet), digits and @ . + - _ only; no spaces. */
const USERNAME_CHARS = /^[\p{L}\p{N}_.@+-]+$/u;

type Credentials = { username: string; email: string; password: string; confirm_password: string; firstName: string; lastName: string };
type Field = keyof Credentials;

/**
 * What is wrong with each field, worked out from the current values every time, so a message such as
 * "Passwords don't match." updates when either password changes. "Required." only when showRequired is set.
 */
const signUpProblems = (c: Credentials, showRequired: boolean): Partial<Record<Field, string>> => {
    const required = (value: string) => (showRequired ? requiredProblem(value) : undefined);
    const username = c.username.trim();
    const email = c.email.trim();
    return problemsOf<Field>({
        username: required(username)
            ?? maxLengthProblem(username, NAME_MAX)
            ?? (username && !USERNAME_CHARS.test(username) ? 'Use only letters, digits and @ . + - _ (no spaces).' : undefined),
        firstName: maxLengthProblem(c.firstName, NAME_MAX),
        lastName: maxLengthProblem(c.lastName, NAME_MAX),
        email: required(email)
            ?? maxLengthProblem(email, EMAIL_MAX)
            ?? (email && !/^\S+@\S+\.\S+$/.test(email) ? 'Enter a valid email address, e.g. name@example.com.' : undefined),
        password: (showRequired && c.password === '' ? 'Required.' : undefined)
            ?? (c.password && c.password.length < PASSWORD_MIN ? `Use at least ${PASSWORD_MIN} characters.` : undefined)
            ?? (c.password && /^\d+$/.test(c.password) ? "Can't be only digits." : undefined),
        confirm_password: (showRequired && c.confirm_password === '' ? 'Required.' : undefined)
            ?? (c.confirm_password && c.confirm_password !== c.password ? "Passwords don't match." : undefined),
    });
};

const SignUpPage = () => {
    const [credentials, setCredentials] = useState<Credentials>({ username: "", email: "", password: "", confirm_password: "", firstName: "", lastName: "" });
    const [showErrors, setShowErrors] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const errors = signUpProblems(credentials, showErrors);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setCredentials((prev) => ({ ...prev, [name]: value }));
    };

    const { fetchData, loading, response, error } = useFetch<{ success: boolean; message: string }>(
        "register/",
        {
            method: "POST",
            body: {
                username: credentials.username,
                email: credentials.email,
                password: credentials.password,
                confirm_password: credentials.confirm_password,
                ...(credentials.firstName && { first_name: credentials.firstName }),
                ...(credentials.lastName && { last_name: credentials.lastName }),
            },
        }
    );

    const { snackbarState, showSnackbar, closeSnackbar } = useSnackbar();

    const handleSubmit = async () => {
        if (loading) return;
        if (Object.keys(signUpProblems(credentials, true)).length) {
            setShowErrors(true);
            showSnackbar('error', 'Check the highlighted fields.');
            return;
        }
        await fetchData();
    };
    const navigate = useNavigate();

    useEffect(() => {
        if (response) {
            showSnackbar("success", response.message ?? "Account created. Please sign in.");
            setTimeout(() => navigate("/sign-in"), 1000);
        }
    }, [response]);

    useEffect(() => {
        if (error) {
            showSnackbar("error", failureMessage("Couldn't create the account.", error));
        }
    }, [error]);

    return (
        <>
            <Box display="flex" justifyContent="center">
                <Box alignItems="center" justifyContent="center" display="flex" flex={1} maxWidth={500} flexDirection="column" gap={2}>
                    <img src={logo} alt="" width="200px" />
                    <Typography variant="h6">Sign Up</Typography>
                    {/* A real form: Enter in any field submits, and password managers recognise it. */}
                    <Box
                        component="form"
                        noValidate
                        onSubmit={(e: React.FormEvent) => { e.preventDefault(); handleSubmit(); }}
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
                            type={showPassword ? "text" : "password"}
                            value={credentials.password}
                            onChange={handleChange}
                            required
                            error={!!errors.password}
                            helperText={errors.password}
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
                                }
                            }}
                        />
                        <TextField
                            fullWidth
                            label="Confirm Password"
                            name="confirm_password"
                            autoComplete="new-password"
                            type={showPassword ? "text" : "password"}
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
                                }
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
                            {"Already have an account? Sign in"}
                        </Link>
                    </Box>
                </Box>
            </Box>
            <GenericSnackbar
                type={snackbarState.type}
                message={snackbarState.message}
                open={snackbarState.open}
                onClose={closeSnackbar}
            />
        </>
    )
}

export default SignUpPage;