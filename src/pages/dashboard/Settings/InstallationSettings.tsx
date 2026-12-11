import { useEffect, useState } from 'react';
import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    CircularProgress,
    IconButton,
    InputAdornment,
    Link,
    Stack,
    TextField,
    Typography,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { useSession } from '@contexts/SessionContext';
import LoadError from '@components/shared/LoadError/LoadError';
import GenericDialog from '@components/shared/GenericDialog/GenericDialog';
import VersionsCard from './VersionsCard';
import { HttpError } from '@utils/httpError';
import { removeNotice } from '@utils/notices';
import { setInstallationMapboxToken } from '@utils/mapBackground';
import {
    INSTALLATION_SETTINGS_PATH,
    InstallationKey,
    InstallationSettingsStatus,
    keyProblem,
    maskedKey,
} from '@utils/installationSettings';

interface KeyCardProps {
    name: InstallationKey;
    title: string;
    what: React.ReactNode;
    whereToGet: React.ReactNode;
    whenNoneSaved: string;
    /** For the Remove confirmation: what happens without the saved key. */
    afterRemoving: string;
    afterSaving: string;
    status: InstallationSettingsStatus;
    saving: boolean;
    onSave: (name: InstallationKey, value: string) => void;
    /** Goes up after each successful save of this key: the field is then emptied. */
    savedTimes: number;
}

/**
 * One key: whether one is saved (its last four characters only), a field for a new one and Remove. The field is
 * masked (the eye shows what was pasted, before saving); after saving it is emptied and the key is never shown again.
 */
const KeyCard = ({
    name,
    title,
    what,
    whereToGet,
    whenNoneSaved,
    afterRemoving,
    afterSaving,
    status,
    saving,
    onSave,
    savedTimes,
}: KeyCardProps) => {
    const saved = status[name];
    const [value, setValue] = useState('');
    const [visible, setVisible] = useState(false);
    const [problem, setProblem] = useState<string | undefined>();
    const [confirmRemove, setConfirmRemove] = useState(false);

    // Saved: the pasted key leaves the page. A failed save keeps it, so it needn't be pasted again.
    useEffect(() => {
        setValue('');
        setVisible(false);
    }, [savedTimes]);

    const save = () => {
        const issue = keyProblem(name, value);
        setProblem(issue);
        if (!issue) onSave(name, value.trim());
    };

    return (
        <Card variant="outlined">
            <CardContent>
                <Typography variant="h6" component="h2" gutterBottom>
                    {title}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    {what}
                </Typography>

                {saved.unreadable ? (
                    <Alert severity="warning" sx={{ mb: 2 }}>
                        A key was saved, but it can no longer be read: the GateKeeper's secret key has changed since.
                        Please save it again.
                    </Alert>
                ) : (
                    <Typography sx={{ mb: 2 }}>
                        {saved.saved ? (
                            <>
                                Saved:{' '}
                                <Box component="span" sx={{ fontFamily: 'monospace' }}>
                                    {maskedKey(saved)}
                                </Box>
                            </>
                        ) : (
                            whenNoneSaved
                        )}
                    </Typography>
                )}

                <Box
                    component="form"
                    autoComplete="off"
                    onSubmit={(event) => {
                        event.preventDefault();
                        save();
                    }}
                    sx={{ display: 'flex', gap: 1, alignItems: 'flex-start', flexWrap: 'wrap' }}
                >
                    <TextField
                        label={saved.saved ? 'Replace with a new key' : 'Key'}
                        value={value}
                        onChange={(event) => {
                            setValue(event.target.value);
                            setProblem(undefined);
                        }}
                        type={visible ? 'text' : 'password'}
                        // Not a password: keeps browsers from filling in a saved sign-in password or offering one.
                        autoComplete="new-password"
                        name={`openagri-${name}`}
                        error={!!problem}
                        helperText={problem ?? whereToGet}
                        sx={{ flex: '1 1 320px' }}
                        slotProps={{
                            htmlInput: { spellCheck: false, 'data-1p-ignore': true, 'data-lpignore': 'true' },
                            input: {
                                endAdornment: (
                                    <InputAdornment position="end">
                                        <IconButton
                                            aria-label={visible ? 'Hide the key' : 'Show the key'}
                                            onClick={() => setVisible((v) => !v)}
                                            edge="end"
                                        >
                                            {visible ? <VisibilityOff /> : <Visibility />}
                                        </IconButton>
                                    </InputAdornment>
                                ),
                            },
                        }}
                    />
                    <Button type="submit" variant="contained" disabled={saving || !value.trim()} sx={{ mt: 1 }}>
                        Save
                    </Button>
                    {saved.saved && (
                        <Button
                            variant="outlined"
                            color="error"
                            disabled={saving}
                            onClick={() => setConfirmRemove(true)}
                            sx={{ mt: 1 }}
                        >
                            Remove
                        </Button>
                    )}
                </Box>
                <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1 }}>
                    {afterSaving}
                </Typography>
            </CardContent>
            <GenericDialog
                open={confirmRemove}
                onClose={() => setConfirmRemove(false)}
                title={`Remove the saved ${title}?`}
                variant="yes-no"
                confirmLabel="Remove"
                onYes={() => onSave(name, '')}
            >
                <Typography>{afterRemoving}</Typography>
            </GenericDialog>
        </Card>
    );
};

/**
 * Settings, Installation: keys for outside services, for platform admins. Saved keys stay with the GateKeeper;
 * this page only ever learns whether one is saved and its last four characters.
 */
const InstallationSettings = () => {
    const { session, setSession } = useSession();
    const { showSnackbar } = useSnackbar();
    const [status, setStatus] = useState<InstallationSettingsStatus | undefined>();
    const load = useFetch<InstallationSettingsStatus>(INSTALLATION_SETTINGS_PATH);
    const update = useFetch<InstallationSettingsStatus>(INSTALLATION_SETTINGS_PATH, { method: 'PATCH' });

    useEffect(() => {
        load.fetchData();
    }, []);

    useEffect(() => {
        if (load.response) setStatus(load.response);
    }, [load.response]);

    const weatherRuns = !!session?.services?.some((s) => s.code === 'WD');
    // The save under way (its answer arrives in update.response), and how often each key was saved.
    const [pending, setPending] = useState<{ name: InstallationKey; value: string } | null>(null);
    const [savedTimes, setSavedTimes] = useState<Record<InstallationKey, number>>({
        openweathermap_api_key: 0,
        mapbox_token: 0,
    });

    const onSave = (name: InstallationKey, value: string) => {
        setPending({ name, value });
        update.fetchData({ body: { [name]: value } });
    };

    useEffect(() => {
        if (!update.response || !pending) return;
        const { name, value } = pending;
        setStatus(update.response);
        if (name === 'mapbox_token') {
            // Maps use it from now on, in this tab and (after /api/me) everywhere else.
            setInstallationMapboxToken(value || undefined);
            setSession((prev) => (prev ? { ...prev, installation: { mapbox_token: value || null } } : prev));
            if (value) removeNotice('hint:mapbox');
        }
        showSnackbar(
            'success',
            value
                ? name === 'openweathermap_api_key'
                    ? 'Saved. The weather service uses the new key within 5 minutes.'
                    : 'Saved. Maps can show satellite pictures now.'
                : 'Removed.',
        );
        setSavedTimes((times) => ({ ...times, [name]: times[name] + 1 }));
        setPending(null);
    }, [update.response]);

    useEffect(() => {
        if (!update.error) return;
        showSnackbar('error', update.error.message);
        setPending(null);
    }, [update.error]);

    if (load.error) {
        const forbidden = load.error instanceof HttpError && load.error.status === 403;
        const missing = load.error instanceof HttpError && load.error.status === 404;
        if (forbidden || missing) {
            return (
                <Alert severity="info">
                    {forbidden
                        ? 'Only platform administrators can change the installation settings.'
                        : "This installation's GateKeeper can't keep keys yet: it needs updating to the current version."}
                </Alert>
            );
        }
        return <LoadError what="the installation settings" error={load.error} onRetry={() => load.fetchData()} />;
    }
    if (!status) return <CircularProgress aria-label="Loading" />;

    return (
        <Stack spacing={3} sx={{ maxWidth: 820 }}>
            <Typography color="text.secondary">
                Keys for the outside services this installation uses, and the versions it runs. A saved key is never
                shown again, here or anywhere else: you only see its last four characters. Only platform administrators
                see this page.
            </Typography>

            <KeyCard
                name="openweathermap_api_key"
                title="OpenWeatherMap API key"
                what={
                    <>
                        For weather forecasts, spraying and drone flight conditions. The weather service gets it from
                        the GateKeeper, where it is kept encrypted.
                        {!weatherRuns &&
                            ' The weather service is not running in this installation: it uses the key once it does.'}
                    </>
                }
                whereToGet={
                    <>
                        Free at{' '}
                        <Link href="https://home.openweathermap.org/api_keys" target="_blank" rel="noopener noreferrer">
                            openweathermap.org
                        </Link>{' '}
                        (sign up, then API keys).
                    </>
                }
                whenNoneSaved="None saved here. The weather service uses the key in its own settings, if it has one."
                afterRemoving="The weather service then uses the key in its own settings, if it has one. Without a key, weather forecasts, spraying and flight conditions are unavailable."
                afterSaving="A key saved here takes precedence over the weather service's own setting."
                status={status}
                saving={update.loading}
                onSave={onSave}
                savedTimes={savedTimes.openweathermap_api_key}
            />

            <KeyCard
                name="mapbox_token"
                title="Mapbox public token"
                what="For satellite pictures on the maps. Browsers need it to load the pictures, so Mapbox tokens are public by design: restrict yours to this dashboard's address in your Mapbox account."
                whereToGet={
                    <>
                        A public token (pk.…) from{' '}
                        <Link
                            href="https://account.mapbox.com/access-tokens/"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            account.mapbox.com
                        </Link>
                        .
                    </>
                }
                whenNoneSaved="None saved here. The maps use the dashboard's own setting, if it has one; otherwise they show the street map only."
                afterRemoving="The maps then use the dashboard's own setting, if it has one; otherwise they show the street map only."
                afterSaving="Satellite pictures still load only for people who choose them."
                status={status}
                saving={update.loading}
                onSave={onSave}
                savedTimes={savedTimes.mapbox_token}
            />

            {status.updated_at && (
                <Typography variant="body2" color="text.secondary">
                    Last changed {new Date(status.updated_at).toLocaleString('en-GB')}
                    {status.updated_by ? ` by ${status.updated_by}` : ''}.
                </Typography>
            )}

            <VersionsCard />
        </Stack>
    );
};

export default InstallationSettings;
