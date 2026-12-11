import { useEffect } from 'react';
import {
    Alert,
    Box,
    Card,
    CardContent,
    Chip,
    CircularProgress,
    Link,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableRow,
    Typography,
} from '@mui/material';
import useFetch from '@hooks/useFetch';
import { HttpError } from '@utils/httpError';
import {
    changesUrl,
    commitUrl,
    ComponentVersion,
    InstallationVersions,
    shortCommit,
    UPDATE_COMMANDS,
    versionsRequest,
} from '@utils/versions';

const External = ({ href, children }: { href: string; children: React.ReactNode }) => (
    <Link href={href} target="_blank" rel="noopener noreferrer">
        {children}
    </Link>
);

const State = ({ part }: { part: ComponentVersion }) => {
    if (part.state === 'up_to_date') return <Chip size="small" color="success" variant="outlined" label="Up to date" />;
    if (part.state === 'update_available') {
        return (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Chip size="small" color="warning" label="Newer version available" />
                <External href={changesUrl(part)}>
                    {part.commits_behind === 1 ? '1 change' : `${part.commits_behind} changes`}
                </External>
            </Box>
        );
    }
    return (
        <Box>
            <Chip size="small" variant="outlined" label="Unknown" />
            {part.reason && (
                <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 0.5 }}>
                    {part.reason}
                </Typography>
            )}
        </Box>
    );
};

/**
 * The version each part of the installation runs and whether a newer one is available (read-only: updating needs
 * the server). Platform admins only, like the rest of Settings, Installation.
 */
const VersionsCard = () => {
    const { fetchData, response, error } = useFetch<InstallationVersions>(versionsRequest());

    useEffect(() => {
        fetchData();
    }, []);

    return (
        <Card variant="outlined">
            <CardContent>
                <Typography variant="h6" component="h2" gutterBottom>
                    Versions
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Which version each part of this installation runs, compared with the latest published build. Nothing
                    is changed from here: updating needs the server.
                </Typography>

                {error ? (
                    <Alert severity="info">
                        {error instanceof HttpError && error.status === 404
                            ? "This installation's GateKeeper can't report versions yet: it needs updating to the current version."
                            : `The versions couldn't be checked: ${error.message}`}
                    </Alert>
                ) : !response ? (
                    <CircularProgress size={24} aria-label="Checking the versions" />
                ) : (
                    <>
                        {!response.check_enabled && (
                            <Alert severity="info" sx={{ mb: 2 }}>
                                Checking for newer versions is switched off on this installation (GK_CHECK_FOR_UPDATES).
                            </Alert>
                        )}
                        <Box sx={{ overflowX: 'auto' }}>
                            <Table size="small" aria-label="Versions">
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Part</TableCell>
                                        <TableCell>Runs</TableCell>
                                        <TableCell>State</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {response.components.map((part) => (
                                        <TableRow key={part.key}>
                                            <TableCell>{part.name}</TableCell>
                                            <TableCell sx={{ fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                                                {commitUrl(part) ? (
                                                    <External href={commitUrl(part)!}>
                                                        {shortCommit(part.running)}
                                                    </External>
                                                ) : (
                                                    '–'
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <State part={part} />
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </Box>
                        <Typography variant="body2" sx={{ mt: 2 }}>
                            To update an installation made with the OpenAgri installer, run on the server, in the
                            installer's folder:{' '}
                            {UPDATE_COMMANDS.map((command, i) => (
                                <span key={command}>
                                    {i > 0 && ', then '}
                                    <Box component="code" sx={{ fontFamily: 'monospace' }}>
                                        {command}
                                    </Box>
                                </span>
                            ))}
                            . Newer builds are published a few minutes after each change.
                        </Typography>
                    </>
                )}
            </CardContent>
        </Card>
    );
};

export default VersionsCard;
