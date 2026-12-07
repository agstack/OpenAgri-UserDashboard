import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { FarmModel } from '@models/Farm';
import { FarmParcelModel } from '@models/FarmParcel';
import {
    Box,
    Button,
    Card,
    CardActionArea,
    CardContent,
    Chip,
    Grid,
    Skeleton,
    Stack,
    Tooltip,
    Typography,
} from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';

import SaveIcon from '@mui/icons-material/Save';
import PolylineIcon from '@mui/icons-material/Polyline';
import { ServiceContextType } from '@layouts/services/FarmCalendarLayout';
import ParcelThumbnail from '@components/shared/ParcelThumbnail/ParcelThumbnail';
import { SATELLITE_CREDIT, satelliteThumbnailUrl } from '@utils/satelliteThumbnail';
import { DeleteSection, DetailHeader, SaveBar } from '@components/shared/DetailPage/DetailPage';
import { deleteConsequence } from '@utils/deleteConsequences';
import { failureMessage, requiredProblem } from '@utils/formValidation';
import { FarmFieldKey, farmFormatProblems, requiredFarmKeys, useFarmDetailsOptional, valueAt } from './farmFields';
import FarmDetailsFields from './FarmDetailsFields';

const FarmPage = () => {
    const { actions } = useOutletContext<ServiceContextType>();
    const canEdit = actions.includes('edit');
    // Only the name is required when Farm Calendar allows it; older versions need every field.
    const detailsOptional = useFarmDetailsOptional();
    const requiredKeys = requiredFarmKeys(detailsOptional);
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
        },
    );

    const {
        fetchData: editFetchData,
        response: editResponse,
        error: editError,
        loading: editLoading,
    } = useFetch<FarmModel>(`proxy/farmcalendar/api/v1/Farm/${id}/?format=json`, {
        method: 'PATCH',
    });

    const {
        fetchData: deleteFetchData,
        response: deleteResponse,
        error: deleteError,
        loading: deleteLoading,
    } = useFetch<boolean>(`proxy/farmcalendar/api/v1/Farm/${id}/?format=json`, {
        method: 'DELETE',
    });

    const {
        fetchData: fetchParcels,
        response: parcelsResponse,
        loading: parcelsLoading,
        error: parcelsError,
    } = useFetch<FarmParcelModel[]>(`proxy/farmcalendar/api/v1/FarmParcels/?format=json`, { method: 'GET' });

    const { showSnackbar } = useSnackbar();

    useEffect(() => {
        fetchData();
        fetchParcels();
    }, []);

    useEffect(() => {
        if (parcelsError) {
            showSnackbar('error', 'Error loading parcels');
        }
    }, [parcelsError]);

    const farmParcels = useMemo(() => {
        if (!Array.isArray(parcelsResponse) || !farm) return [];
        return parcelsResponse.filter((p) => p.farm?.['@id'] === farm['@id']);
    }, [parcelsResponse, farm]);

    useEffect(() => {
        if (error) {
            showSnackbar('error', failureMessage("Couldn't load the farm.", error));
        }
    }, [error]);

    useEffect(() => {
        if (editError) {
            showSnackbar('error', failureMessage("Couldn't save the farm.", editError));
        }
    }, [editError]);

    useEffect(() => {
        if (deleteError) {
            showSnackbar('error', failureMessage("Couldn't delete the farm.", deleteError));
        }
    }, [deleteError]);

    useEffect(() => {
        if (response) {
            setFarm(response);
            setTitle(response.name);
        }
    }, [response]);

    const navigate = useNavigate();
    useEffect(() => {
        if (editResponse) {
            navigate('/farm-locations/farms');
        }
    }, [editResponse]);

    // Leave the page only once the server confirms the delete; on failure the error message shows.
    useEffect(() => {
        if (deleteResponse) navigate('/farm-locations/farms');
    }, [deleteResponse]);

    const handleDelete = () => {
        deleteFetchData();
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const keys = name.split('.');

        setFarm((prev) => {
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

    const problems = farmFormatProblems(farm, response ?? undefined);
    const missing = (key: FarmFieldKey) => requiredKeys.has(key) && Boolean(requiredProblem(valueAt(farm, key)));
    const hasProblems = Array.from(requiredKeys).some(missing) || Object.keys(problems).length > 0;

    const fieldProps = (key: FarmFieldKey) => {
        const problem = (showErrors && missing(key) ? 'Required.' : undefined) ?? problems[key];
        return {
            slotProps: { input: { readOnly: !canEdit } },
            name: key,
            value: valueAt(farm, key),
            onChange: handleChange,
            required: requiredKeys.has(key),
            error: Boolean(problem),
            helperText: problem,
        };
    };

    const handleEdit = () => {
        if (!farm) return;
        setShowErrors(true);
        if (hasProblems) {
            showSnackbar('error', 'Check the highlighted fields.');
            setTimeout(
                () => document.querySelector('.Mui-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
                50,
            );
            return;
        }
        editFetchData({ body: farm });
    };

    return (
        <>
            {loading && <Skeleton variant="rectangular" height={48} />}
            {!loading && !error && (
                <Box display={'flex'} flexDirection={'column'} gap={2}>
                    <DetailHeader title={title || 'Farm'} />
                    <Card>
                        <CardContent>
                            <FarmDetailsFields fieldProps={fieldProps} detailsOptional={detailsOptional} />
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
                            <>
                                <Grid container spacing={2}>
                                    {farmParcels.map((p) => {
                                        const parcelId = p['@id'].split(':').pop() ?? '';
                                        const hasPolygon = !!p.hasGeometry?.asWKT?.trim();
                                        const depictionUrl = (p.depiction || '').trim();
                                        return (
                                            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={p['@id']}>
                                                <Card variant="outlined" sx={{ height: '100%' }}>
                                                    <CardActionArea
                                                        onClick={() =>
                                                            navigate(`/farm-locations/farm-parcel/${parcelId}`)
                                                        }
                                                        sx={{ height: '100%' }}
                                                    >
                                                        <CardContent>
                                                            <Stack
                                                                direction="row"
                                                                alignItems="flex-start"
                                                                spacing={1.5}
                                                            >
                                                                <ParcelThumbnail
                                                                    depictionUrl={depictionUrl}
                                                                    wkt={p.hasGeometry?.asWKT}
                                                                    identifier={p.identifier}
                                                                    size={64}
                                                                />
                                                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                                                    <Stack
                                                                        direction="row"
                                                                        justifyContent="space-between"
                                                                        alignItems="flex-start"
                                                                        spacing={1}
                                                                    >
                                                                        <Typography
                                                                            variant="h6"
                                                                            sx={{ wordBreak: 'break-word' }}
                                                                        >
                                                                            {p.identifier || 'Unnamed parcel'}
                                                                        </Typography>
                                                                        {hasPolygon && (
                                                                            <Tooltip title="Has polygon">
                                                                                <PolylineIcon
                                                                                    fontSize="small"
                                                                                    color="primary"
                                                                                />
                                                                            </Tooltip>
                                                                        )}
                                                                    </Stack>
                                                                </Box>
                                                            </Stack>
                                                            <Stack
                                                                direction="row"
                                                                spacing={1}
                                                                sx={{ mt: 1, flexWrap: 'wrap', gap: 0.5 }}
                                                            >
                                                                {p.category && <Chip size="small" label={p.category} />}
                                                                {p.area && (
                                                                    <Chip
                                                                        size="small"
                                                                        variant="outlined"
                                                                        label={`${p.area} m2`}
                                                                    />
                                                                )}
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
                                                                    <Typography
                                                                        variant="body2"
                                                                        color="text.secondary"
                                                                        sx={{
                                                                            overflow: 'hidden',
                                                                            textOverflow: 'ellipsis',
                                                                            display: '-webkit-box',
                                                                            WebkitLineClamp: 2,
                                                                            WebkitBoxOrient: 'vertical',
                                                                        }}
                                                                    >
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
                                {farmParcels.some(
                                    (parcel) =>
                                        !(parcel.depiction || '').trim() &&
                                        satelliteThumbnailUrl(parcel.hasGeometry?.asWKT, 64),
                                ) && (
                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                        component="p"
                                        sx={{ mt: 1, textAlign: 'right' }}
                                    >
                                        {SATELLITE_CREDIT}
                                    </Typography>
                                )}
                            </>
                        )}
                    </Box>
                    <DeleteSection
                        thing="farm"
                        name={title}
                        consequence={deleteConsequence(
                            'farm',
                            parcelsLoading || parcelsError ? undefined : farmParcels.length,
                        )}
                        onConfirm={handleDelete}
                        canDelete={canDelete && !editLoading}
                        busy={deleteLoading}
                    />
                </Box>
            )}
        </>
    );
};

export default FarmPage;
