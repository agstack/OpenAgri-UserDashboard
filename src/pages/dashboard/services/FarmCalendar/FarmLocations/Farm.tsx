import GenericSnackbar from "@components/shared/GenericSnackbar/GenericSnackbar";
import useFetch from "@hooks/useFetch";
import useSnackbar from "@hooks/useSnackbar";
import { FarmModel } from "@models/Farm";
import { FarmParcelModel } from "@models/FarmParcel";
import { Box, Button, Card, CardActionArea, CardContent, Chip, Grid, Skeleton, Stack, TextField, Tooltip, Typography } from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";

import SaveIcon from '@mui/icons-material/Save';
import PolylineIcon from '@mui/icons-material/Polyline';
import useDialog from "@hooks/useDialog";
import GenericDialog from "@components/shared/GenericDialog/GenericDialog";
import { ServiceContextType } from "@layouts/services/FarmCalendarLayout";
import ParcelThumbnail from "@components/shared/ParcelThumbnail/ParcelThumbnail";
import { DetailHeader, SaveBar } from "@components/shared/DetailPage/DetailPage";
import { failureMessage, maxLengthProblem, problemsOf, requiredProblem } from "@utils/formValidation";

type FarmFieldKey =
    | 'name' | 'description' | 'administrator'
    | 'contactPerson.firstname' | 'contactPerson.lastname'
    | 'telephone' | 'vatID'
    | 'address.adminUnitL1' | 'address.adminUnitL2' | 'address.addressArea'
    | 'address.municipality' | 'address.community' | 'address.locatorName';

// The Farm Calendar API requires every field (apis/serializers/farm_parcels.py, FarmSerializer).
const REQUIRED_KEYS = new Set<FarmFieldKey>([
    'name', 'description', 'administrator',
    'contactPerson.firstname', 'contactPerson.lastname',
    'telephone', 'vatID',
    'address.adminUnitL1', 'address.adminUnitL2', 'address.addressArea',
    'address.municipality', 'address.community', 'address.locatorName',
]);

const isReq = (key: FarmFieldKey) => REQUIRED_KEYS.has(key);

// Column sizes of the Farm model; longer text makes the server fail. The description has no limit.
const MAX_LENGTH: Partial<Record<FarmFieldKey, number>> = {
    name: 255, administrator: 255,
    'contactPerson.firstname': 255, 'contactPerson.lastname': 255,
    telephone: 20, vatID: 50,
    'address.adminUnitL1': 255, 'address.adminUnitL2': 255, 'address.addressArea': 255,
    'address.municipality': 255, 'address.community': 255, 'address.locatorName': 255,
};

const valueAt = (farm: FarmModel | undefined, key: FarmFieldKey): string => {
    let current: unknown = farm;
    for (const part of key.split('.')) current = (current as Record<string, unknown> | undefined)?.[part];
    return typeof current === 'string' ? current : '';
};

/** Digits, spaces, + ( ) - and dots, with 6 to 15 digits (the most a phone number can have). */
const telephoneProblem = (value: string): string | undefined => {
    const text = value.trim();
    if (!text) return undefined;
    if (!/^\+?[0-9 ().-]+$/.test(text)) return 'Use only digits, spaces, brackets, dashes or dots, with an optional + at the start.';
    const digits = text.replace(/\D/g, '').length;
    if (digits < 6 || digits > 15) return 'Enter a phone number with 6 to 15 digits.';
    return undefined;
};

/** Letters and digits, with spaces, dots or dashes between them (e.g. "EL 123456789"). */
const vatIdProblem = (value: string): string | undefined => {
    const text = value.trim();
    return text && !/^[A-Za-z0-9 .-]+$/.test(text) ? 'Use only letters, digits, spaces, dots and dashes.' : undefined;
};

/** The format rules apply to new or changed values only, so a farm saved earlier can still be edited. */
const formatProblems = (farm: FarmModel | undefined, saved?: FarmModel) => problemsOf<FarmFieldKey>({
    ...Object.fromEntries(Array.from(REQUIRED_KEYS).map(key => {
        const max = MAX_LENGTH[key];
        return [key, max ? maxLengthProblem(valueAt(farm, key), max) : undefined];
    })),
    telephone: maxLengthProblem(valueAt(farm, 'telephone'), 20)
        ?? (valueAt(farm, 'telephone').trim() === valueAt(saved, 'telephone').trim() ? undefined : telephoneProblem(valueAt(farm, 'telephone'))),
    vatID: maxLengthProblem(valueAt(farm, 'vatID'), 50)
        ?? (valueAt(farm, 'vatID').trim() === valueAt(saved, 'vatID').trim() ? undefined : vatIdProblem(valueAt(farm, 'vatID'))),
});

const FarmPage = () => {
    const { actions } = useOutletContext<ServiceContextType>();
    const canEdit = actions.includes('edit');
    const canDelete = actions.includes('delete');

    const [farm, setFarm] = useState<FarmModel>();
    const [title, setTitle] = useState<string>('');
    // "Required." shows only after the first save attempt; length and format problems show while typing.
    const [showErrors, setShowErrors] = useState(false);

    const { id } = useParams();
    const { fetchData, loading, response, error } = useFetch<FarmModel>(
        `proxy/farmcalendar/api/v1/Farm/${id}/?format=json`,
        {
            method: 'GET',
        }
    );

    const { fetchData: editFetchData, response: editResponse, error: editError, loading: editLoading } = useFetch<FarmModel>(
        `proxy/farmcalendar/api/v1/Farm/${id}/?format=json`,
        {
            method: 'PATCH',
        }
    );

    const { fetchData: deleteFetchData, response: deleteResponse, error: deleteError, loading: deleteLoading } = useFetch<boolean>(
        `proxy/farmcalendar/api/v1/Farm/${id}/?format=json`,
        {
            method: 'DELETE',
        }
    );

    const { fetchData: fetchParcels, response: parcelsResponse, loading: parcelsLoading, error: parcelsError } = useFetch<FarmParcelModel[]>(
        `proxy/farmcalendar/api/v1/FarmParcels/?format=json`,
        { method: 'GET' },
    );

    const { dialogProps, showDialog } = useDialog();

    const handleCloseDialog = () => {
        dialogProps.onClose();
    };

    const { snackbarState, showSnackbar, closeSnackbar } = useSnackbar();

    useEffect(() => {
        fetchData();
        fetchParcels();
    }, [])

    useEffect(() => {
        if (parcelsError) {
            showSnackbar('error', 'Error loading parcels');
        }
    }, [parcelsError])

    const farmParcels = useMemo(() => {
        if (!Array.isArray(parcelsResponse) || !farm) return [];
        return parcelsResponse.filter(p => p.farm?.["@id"] === farm["@id"]);
    }, [parcelsResponse, farm])

    useEffect(() => {
        if (error) {
            showSnackbar('error', failureMessage("Couldn't load the farm.", error));
        }
    }, [error])

    useEffect(() => {
        if (editError) {
            showSnackbar('error', failureMessage("Couldn't save the farm.", editError));
        }
    }, [editError])

    useEffect(() => {
        if (deleteError) {
            showSnackbar('error', failureMessage("Couldn't delete the farm.", deleteError));
        }
    }, [deleteError])

    useEffect(() => {
        if (response) {
            setFarm(response);
            setTitle(response.name);
        }
    }, [response])

    const navigate = useNavigate();
    useEffect(() => {
        if (editResponse) {
            navigate("/farm-locations/farms");
        }
    }, [editResponse])

    // Leave the page only once the server confirms the delete; on failure the error message shows.
    useEffect(() => {
        if (deleteResponse) navigate("/farm-locations/farms");
    }, [deleteResponse]);

    const handleDelete = () => {
        deleteFetchData();
    };


    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const keys = name.split('.');

        setFarm(prev => {
            if (!prev) return undefined;

            const newState = JSON.parse(JSON.stringify(prev)) as FarmModel;
            let currentLevel = newState as unknown as Record<string, unknown>;
            for (let i = 0; i < keys.length - 1; i++) {
                // A farm saved without a contact person comes back with an empty object, or none at all.
                currentLevel[keys[i]] ??= {};
                currentLevel = currentLevel[keys[i]] as Record<string, unknown>;
            }
            currentLevel[keys[keys.length - 1]] = value;

            return newState;
        });
    };


    const problems = formatProblems(farm, response ?? undefined);
    const missing = (key: FarmFieldKey) => isReq(key) && Boolean(requiredProblem(valueAt(farm, key)));
    const hasProblems = Array.from(REQUIRED_KEYS).some(missing) || Object.keys(problems).length > 0;

    const fieldProps = (key: FarmFieldKey) => {
        const problem = (showErrors && missing(key) ? 'Required.' : undefined) ?? problems[key];
        return {
            slotProps: { input: { readOnly: !canEdit } },
            name: key,
            value: valueAt(farm, key),
            onChange: handleChange,
            required: isReq(key),
            error: Boolean(problem),
            helperText: problem,
        };
    };

    const handleEdit = () => {
        if (!farm) return;
        setShowErrors(true);
        if (hasProblems) {
            showSnackbar('error', 'Check the highlighted fields.');
            setTimeout(() => document.querySelector('.Mui-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
            return;
        }
        editFetchData({ body: farm });
    };

    return (
        <>
            {loading && <Skeleton variant="rectangular" height={48} />}
            {
                !loading && !error &&
                <Box display={'flex'} flexDirection={'column'} gap={2}>
                    <DetailHeader
                        title={title || 'Farm'}
                        thing="farm"
                        canDelete={canDelete}
                        busy={deleteLoading || editLoading}
                        onDelete={() => showDialog({ title: `Delete farm "${title}"?`, variant: 'yes-no', children: <></> })}
                    />
                    <Card>
                        <CardContent>
                            <Stack direction={'column'} spacing={2} >
                                <TextField fullWidth margin="normal" label="Farm name" {...fieldProps('name')} />
                                <TextField fullWidth margin="normal" label="Farm administrator" {...fieldProps('administrator')} />
                                <TextField fullWidth margin="normal" multiline rows={3} label="Farm description" {...fieldProps('description')} />
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                                    <TextField fullWidth margin="normal" label="Contact person first name" {...fieldProps('contactPerson.firstname')} />
                                    <TextField fullWidth margin="normal" label="Contact person last name" {...fieldProps('contactPerson.lastname')} />
                                </Stack>
                                <TextField fullWidth margin="normal" type="tel" label="Contact telephone" {...fieldProps('telephone')} />
                                <TextField fullWidth margin="normal" label="VAT ID" {...fieldProps('vatID')} />
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                                    <TextField fullWidth margin="normal" label="Region" {...fieldProps('address.adminUnitL1')} />
                                    <TextField fullWidth margin="normal" label="Subregion" {...fieldProps('address.adminUnitL2')} />
                                </Stack>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                                    <TextField fullWidth margin="normal" label="Address area" {...fieldProps('address.addressArea')} />
                                    <TextField fullWidth margin="normal" label="Municipality" {...fieldProps('address.municipality')} />
                                </Stack>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                                    <TextField fullWidth margin="normal" label="Community" {...fieldProps('address.community')} />
                                    <TextField fullWidth margin="normal" label="Locator name" {...fieldProps('address.locatorName')} />
                                </Stack>
                            </Stack>
                        </CardContent>
                    </Card>
                    <SaveBar>
                        <Button
                            variant="contained"
                            color="primary"
                            startIcon={<SaveIcon />}
                            loading={editLoading}
                            loadingPosition="start"
                            disabled={!canEdit || deleteLoading}
                            onClick={handleEdit}
                        >
                            Save changes
                        </Button>
                    </SaveBar>
                    <Box sx={{ mt: 2 }}>
                        <Typography variant="h5" gutterBottom>
                            Parcels ({farmParcels.length})
                        </Typography>
                        {parcelsLoading && (
                            <Grid container spacing={2}>
                                {Array.from({ length: 3 }).map((_, i) => (
                                    <Grid size={{ xs: 12, sm: 6, md: 4 }} key={i}>
                                        <Skeleton variant="rectangular" height={160} />
                                    </Grid>
                                ))}
                            </Grid>
                        )}
                        {!parcelsLoading && farmParcels.length === 0 && (
                            <Typography color="text.secondary">No parcels assigned to this farm.</Typography>
                        )}
                        {!parcelsLoading && farmParcels.length > 0 && (
                            <Grid container spacing={2}>
                                {farmParcels.map(p => {
                                    const parcelId = p["@id"].split(':').pop() ?? '';
                                    const hasPolygon = !!p.hasGeometry?.asWKT?.trim();
                                    const depictionUrl = (p.depiction || '').trim();
                                    return (
                                        <Grid size={{ xs: 12, sm: 6, md: 4 }} key={p["@id"]}>
                                            <Card variant="outlined" sx={{ height: '100%' }}>
                                                <CardActionArea
                                                    onClick={() => navigate(`/farm-locations/farm-parcel/${parcelId}`)}
                                                    sx={{ height: '100%' }}
                                                >
                                                    <CardContent>
                                                        <Stack direction="row" alignItems="flex-start" spacing={1.5}>
                                                            <ParcelThumbnail
                                                                depictionUrl={depictionUrl}
                                                                wkt={p.hasGeometry?.asWKT}
                                                                identifier={p.identifier}
                                                                size={64}
                                                            />
                                                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                                                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                                                                    <Typography variant="h6" sx={{ wordBreak: 'break-word' }}>
                                                                        {p.identifier || 'Unnamed parcel'}
                                                                    </Typography>
                                                                    {hasPolygon && (
                                                                        <Tooltip title="Has polygon">
                                                                            <PolylineIcon fontSize="small" color="primary" />
                                                                        </Tooltip>
                                                                    )}
                                                                </Stack>
                                                            </Box>
                                                        </Stack>
                                                        <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', gap: 0.5 }}>
                                                            {p.category && <Chip size="small" label={p.category} />}
                                                            {p.area && <Chip size="small" variant="outlined" label={`${p.area} m2`} />}
                                                        </Stack>
                                                        <Stack spacing={0.5} sx={{ mt: 1.5 }}>
                                                            {p.inRegion && (
                                                                <Typography variant="body2" color="text.secondary">
                                                                    Region: {p.inRegion}
                                                                </Typography>
                                                            )}
                                                            {p.hasToponym && (
                                                                <Typography variant="body2" color="text.secondary">
                                                                    Toponym: {p.hasToponym}
                                                                </Typography>
                                                            )}
                                                            {p.description && (
                                                                <Typography variant="body2" color="text.secondary" sx={{
                                                                    overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box',
                                                                    WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                                                                }}>
                                                                    {p.description}
                                                                </Typography>
                                                            )}
                                                        </Stack>
                                                    </CardContent>
                                                </CardActionArea>
                                            </Card>
                                        </Grid>
                                    );
                                })}
                            </Grid>
                        )}
                    </Box>
                </Box>
            }
            <GenericDialog {...dialogProps} onClose={handleCloseDialog} onYes={handleDelete} />
            <GenericSnackbar
                type={snackbarState.type}
                message={snackbarState.message}
                open={snackbarState.open}
                onClose={closeSnackbar}
            />
        </>
    )
}

export default FarmPage;