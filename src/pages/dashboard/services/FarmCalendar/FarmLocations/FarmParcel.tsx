import GenericSelect from '@components/shared/GenericSelect/GenericSelect';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { FarmModel } from '@models/Farm';
import { FarmParcelModel } from '@models/FarmParcel';
import {
    Box,
    Button,
    Card,
    CardContent,
    Checkbox,
    FormControlLabel,
    Skeleton,
    Stack,
    TextField,
    Typography,
} from '@mui/material';
import { DateTimePicker } from '@mui/x-date-pickers';
import dayjs, { Dayjs } from 'dayjs';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom';

import SaveIcon from '@mui/icons-material/Save';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import { DeleteSection, DetailHeader, SaveBar } from '@components/shared/DetailPage/DetailPage';
import { deleteConsequence } from '@utils/deleteConsequences';
import { countRecords, FIELD_NOTEBOOK_SECTIONS } from '@utils/reportPrecheck';
import { ServiceContextType } from '@layouts/services/FarmCalendarLayout';
import WKTPolygonMap from '@components/shared/WKTPolygonMap/WKTPolygonMap';
import GeoIdSource from '@components/shared/GeoIdSource/GeoIdSource';
import { parcelGeoId } from '@utils/geoId';
import ParcelAreaField from '@components/shared/ParcelAreaField/ParcelAreaField';
import { wktFirstLatLong } from '@utils/wktPolygon';
import { useSession } from '@contexts/SessionContext';
import { generateFieldNotebook } from '@utils/generateReport';
import { failureMessage, normaliseNumber, requiredProblem } from '@utils/formValidation';
import {
    Coordinates,
    OPEN_ENDED_HINT,
    ParcelDates,
    ParcelFieldKey,
    coordinateText,
    parcelProblems,
    requiredParcelKeys,
    useParcelDetailsOptional,
} from './parcelFields';

const textOf = (value: string | number | null | undefined) => (value == null ? '' : String(value));

const FarmParcelPage = () => {
    const { actions } = useOutletContext<ServiceContextType>();
    const canEdit = actions.includes('edit');
    const canDelete = actions.includes('delete');

    const { session } = useSession();

    const [parcel, setParcel] = useState<FarmParcelModel>();
    const [title, setTitle] = useState<string>('');

    const [selectedFarm, setSelectedFarm] = useState<string>('');
    const [notebookLoading, setNotebookLoading] = useState<boolean>(false);
    // Dates and coordinates are kept as typed, so half-typed or wrong input can be pointed out instead of lost.
    const [dates, setDates] = useState<ParcelDates>({ validFrom: null, validTo: null });
    const [coords, setCoords] = useState<Coordinates>({ lat: '', long: '' });
    // "Required." shows only after the first save attempt; format and range problems show while typing.
    const [showErrors, setShowErrors] = useState(false);
    // The validity dates, region and toponym are optional when Farm Calendar allows it; older versions need them.
    const detailsOptional = useParcelDetailsOptional();
    const requiredKeys = requiredParcelKeys(detailsOptional);
    const isReq = (key: ParcelFieldKey) => requiredKeys.has(key);

    const { id } = useParams();
    const { fetchData, loading, response, error } = useFetch<FarmParcelModel>(
        `proxy/farmcalendar/api/v1/FarmParcels/${id}/?format=json`,
        {
            method: 'GET',
        },
    );

    const {
        fetchData: editFetchData,
        response: editResponse,
        error: editError,
        loading: editLoading,
    } = useFetch<FarmParcelModel>(`proxy/farmcalendar/api/v1/FarmParcels/${id}/?format=json`, {
        method: 'PATCH',
    });

    const {
        fetchData: deleteFetchData,
        response: deleteResponse,
        error: deleteError,
        loading: deleteLoading,
    } = useFetch<boolean>(`proxy/farmcalendar/api/v1/FarmParcels/${id}/?format=json`, {
        method: 'DELETE',
    });

    const { showSnackbar } = useSnackbar();

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        if (error) {
            showSnackbar('error', failureMessage("Couldn't load the parcel.", error));
        }
    }, [error]);

    useEffect(() => {
        if (editError) {
            showSnackbar('error', failureMessage("Couldn't save the parcel.", editError));
        }
    }, [editError]);

    useEffect(() => {
        if (deleteError) {
            showSnackbar('error', failureMessage("Couldn't delete the parcel.", deleteError));
        }
    }, [deleteError]);

    useEffect(() => {
        if (response) {
            setParcel({
                ...response,
                area: textOf(response.area),
                hasIrrigationFlow: textOf(response.hasIrrigationFlow),
            });
            setDates({
                validFrom: response.validFrom ? dayjs(response.validFrom) : null,
                validTo: response.validTo ? dayjs(response.validTo) : null,
            });
            setCoords({ lat: textOf(response.location?.lat), long: textOf(response.location?.long) });
            setTitle(response.identifier);
            setSelectedFarm(response.farm['@id'].split(':')[3]);
        }
    }, [response]);

    const navigate = useNavigate();
    const location = useLocation();
    const returnTo = (location.state as { from?: string } | null)?.from || '/farm-locations/farm-parcels';

    useEffect(() => {
        if (editResponse) {
            navigate(returnTo);
        }
    }, [editResponse]);

    // Leave the page only once the server confirms the delete; on failure the error message shows.
    useEffect(() => {
        if (deleteResponse) navigate(returnTo);
    }, [deleteResponse]);

    const handleDelete = () => {
        deleteFetchData();
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        const checked = (e.target as HTMLInputElement).checked;

        if (name === 'location.lat' || name === 'location.long') {
            setCoords((prev) => ({ ...prev, [name === 'location.lat' ? 'lat' : 'long']: value }));
            return;
        }

        setParcel((prev) => (prev ? { ...prev, [name]: type === 'checkbox' ? checked : value } : prev));
    };

    const handleValidDateChange = (fieldName: keyof ParcelDates) => (val: Dayjs | null) => {
        setDates((prev) => ({ ...prev, [fieldName]: val }));
    };

    const handleGeometryChange = (wkt: string) => {
        const coord = wktFirstLatLong(wkt);
        setParcel((prev) => (prev ? { ...prev, hasGeometry: { ...prev.hasGeometry, asWKT: wkt } } : prev));
        if (coord) setCoords({ lat: coordinateText(coord.lat), long: coordinateText(coord.long) });
    };

    const fieldEmpty = (key: ParcelFieldKey): boolean => {
        if (!parcel) return true;
        switch (key) {
            case 'farm':
                return !selectedFarm;
            case 'validFrom':
                return !dates.validFrom;
            case 'validTo':
                return !dates.validTo;
            case 'location.lat':
                return !coords.lat.trim();
            case 'location.long':
                return !coords.long.trim();
            case 'hasGeometry.asWKT':
                return !parcel.hasGeometry?.asWKT?.trim();
            default:
                return Boolean(requiredProblem(parcel[key]));
        }
    };

    const { validFrom, validTo } = dates;
    const problems = parcelProblems(parcel, dates, coords);

    const hasProblems = Array.from(requiredKeys).some(fieldEmpty) || Object.keys(problems).length > 0;

    const problemFor = (key: ParcelFieldKey) =>
        (showErrors && isReq(key) && fieldEmpty(key) ? 'Required.' : undefined) ?? problems[key];

    const validation = (key: ParcelFieldKey) => {
        const problem = problemFor(key);
        return { required: isReq(key), error: Boolean(problem), helperText: problem };
    };

    const textProps = (key: Exclude<ParcelFieldKey, 'farm' | 'validFrom' | 'validTo' | 'hasGeometry.asWKT'>) => ({
        name: key,
        value: key === 'location.lat' ? coords.lat : key === 'location.long' ? coords.long : (parcel?.[key] ?? ''),
        onChange: handleChange,
        ...validation(key),
    });

    const readOnlyInput = { input: { readOnly: !canEdit } };
    // Text inputs with a decimal keyboard: a number input would hide what was typed when it is not a number.
    const decimalInput = { ...readOnlyInput, htmlInput: { inputMode: 'decimal' as const } };

    const handleEdit = () => {
        if (!parcel) return;
        setShowErrors(true);
        if (hasProblems) {
            showSnackbar('error', 'Check the highlighted fields.');
            setTimeout(
                () => document.querySelector('.Mui-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
                50,
            );
            return;
        }
        editFetchData({
            body: {
                ...parcel,
                validFrom: validFrom?.toISOString() ?? null,
                validTo: validTo?.toISOString() ?? null,
                area: normaliseNumber(parcel.area),
                hasIrrigationFlow: normaliseNumber(parcel.hasIrrigationFlow) || null,
                depiction: parcel.depiction?.trim() || null,
                location: { ...parcel.location, lat: normaliseNumber(coords.lat), long: normaliseNumber(coords.long) },
                // Send the farm chosen in the picker (same format as adding a parcel).
                farm: { ...parcel.farm, '@type': 'Farm', '@id': `urn:farmcalendar:Farm:${selectedFarm}` },
            },
        });
    };

    const centre = {
        lat: coords.lat.trim() && !problems['location.lat'] ? Number(normaliseNumber(coords.lat)) : null,
        long: coords.long.trim() && !problems['location.long'] ? Number(normaliseNumber(coords.long)) : null,
    };

    return (
        <>
            {loading && <Skeleton variant="rectangular" height={48} />}
            {!(loading || error) && (
                <Box display={'flex'} flexDirection={'column'} gap={2}>
                    <DetailHeader title={parcel?.identifier || title} subtitle={parcel?.hasToponym || undefined} />
                    <Card>
                        <CardContent>
                            <Stack direction={'column'} spacing={2}>
                                {parcel && (
                                    <GenericSelect<FarmModel>
                                        canEdit={canEdit}
                                        endpoint="proxy/farmcalendar/api/v1/Farm/?format=json"
                                        label="Selected farm"
                                        {...validation('farm')}
                                        selectedValue={selectedFarm}
                                        setSelectedValue={setSelectedFarm}
                                        getOptionLabel={(item) => `${item.name}`}
                                        getOptionValue={(item) => item['@id'].split(':')[3]}
                                    ></GenericSelect>
                                )}
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                                    <TextField
                                        slotProps={readOnlyInput}
                                        fullWidth
                                        margin="normal"
                                        label="Parcel identifier"
                                        {...textProps('identifier')}
                                    />
                                    <TextField
                                        slotProps={readOnlyInput}
                                        fullWidth
                                        margin="normal"
                                        label="Parcel type"
                                        {...textProps('category')}
                                    />
                                </Stack>
                                <TextField
                                    slotProps={{ input: { readOnly: !canEdit } }}
                                    fullWidth
                                    margin="normal"
                                    multiline
                                    rows={3}
                                    label="Parcel description"
                                    name="description"
                                    value={parcel?.description ?? ''}
                                    onChange={handleChange}
                                />
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                                    <Box flex={1} width={'100%'}>
                                        <DateTimePicker
                                            readOnly={!canEdit}
                                            label="Valid from"
                                            value={validFrom}
                                            onChange={handleValidDateChange('validFrom')}
                                            slotProps={{
                                                field: { clearable: detailsOptional && canEdit },
                                                textField: {
                                                    fullWidth: true,
                                                    margin: 'normal',
                                                    ...validation('validFrom'),
                                                },
                                            }}
                                        />
                                    </Box>
                                    <Box flex={1} width={'100%'}>
                                        <DateTimePicker
                                            readOnly={!canEdit}
                                            label="Valid to"
                                            value={validTo}
                                            onChange={handleValidDateChange('validTo')}
                                            slotProps={{
                                                field: { clearable: detailsOptional && canEdit },
                                                textField: {
                                                    fullWidth: true,
                                                    margin: 'normal',
                                                    ...validation('validTo'),
                                                    helperText:
                                                        problemFor('validTo') ??
                                                        (detailsOptional && canEdit ? OPEN_ENDED_HINT : undefined),
                                                },
                                            }}
                                        />
                                    </Box>
                                </Stack>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                                    <TextField
                                        slotProps={readOnlyInput}
                                        fullWidth
                                        margin="normal"
                                        label="Region"
                                        {...textProps('inRegion')}
                                    />
                                    <TextField
                                        slotProps={readOnlyInput}
                                        fullWidth
                                        margin="normal"
                                        label="Toponym"
                                        {...textProps('hasToponym')}
                                    />
                                </Stack>
                                <Stack flexWrap={'wrap'} direction={'row'} spacing={3} alignItems="center">
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                disableRipple={!canEdit}
                                                name="isNitroArea"
                                                checked={!!parcel?.isNitroArea}
                                                onChange={canEdit ? handleChange : () => {}}
                                            />
                                        }
                                        label="Nitro area"
                                    />
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                disableRipple={!canEdit}
                                                name="isNatura2000Area"
                                                checked={!!parcel?.isNatura2000Area}
                                                onChange={canEdit ? handleChange : () => {}}
                                            />
                                        }
                                        label="Natura 2000 area"
                                    />
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                disableRipple={!canEdit}
                                                name="isPdopgArea"
                                                checked={!!parcel?.isPdopgArea}
                                                onChange={canEdit ? handleChange : () => {}}
                                            />
                                        }
                                        label="PDOPG area"
                                    />
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                disableRipple={!canEdit}
                                                name="isIrrigated"
                                                checked={!!parcel?.isIrrigated}
                                                onChange={canEdit ? handleChange : () => {}}
                                            />
                                        }
                                        label="Irrigated"
                                    />
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                disableRipple={!canEdit}
                                                name="isCultivatedInLevels"
                                                checked={!!parcel?.isCultivatedInLevels}
                                                onChange={canEdit ? handleChange : () => {}}
                                            />
                                        }
                                        label="Cultivated in levels"
                                    />
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                disableRipple={!canEdit}
                                                name="isGroundSlope"
                                                checked={!!parcel?.isGroundSlope}
                                                onChange={canEdit ? handleChange : () => {}}
                                            />
                                        }
                                        label="Ground slope"
                                    />
                                </Stack>
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                                    <ParcelAreaField
                                        value={parcel?.area ?? ''}
                                        onChange={(area) => setParcel((prev) => (prev ? { ...prev, area } : prev))}
                                        boundaryWkt={parcel?.hasGeometry?.asWKT ?? ''}
                                        readOnly={!canEdit}
                                        {...validation('area')}
                                    />
                                    <TextField
                                        slotProps={readOnlyInput}
                                        fullWidth
                                        margin="normal"
                                        label="Image URL (override)"
                                        {...textProps('depiction')}
                                        helperText={
                                            problemFor('depiction') ??
                                            'If empty, the parcel boundary polygon is rendered as the thumbnail.'
                                        }
                                    />
                                </Stack>
                                <TextField
                                    slotProps={decimalInput}
                                    fullWidth
                                    margin="normal"
                                    label="Irrigation flow (units)"
                                    {...textProps('hasIrrigationFlow')}
                                />
                                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                                    <TextField
                                        slotProps={decimalInput}
                                        fullWidth
                                        margin="normal"
                                        label="Latitude"
                                        {...textProps('location.lat')}
                                    />
                                    <TextField
                                        slotProps={decimalInput}
                                        fullWidth
                                        margin="normal"
                                        label="Longitude"
                                        {...textProps('location.long')}
                                    />
                                </Stack>
                                <TextField
                                    disabled
                                    slotProps={{ input: { readOnly: true } }}
                                    fullWidth
                                    margin="normal"
                                    label="Geo ID"
                                    value={parcelGeoId(parcel?.hasGeometry?.['@id'])}
                                />
                                <GeoIdSource geoId={parcelGeoId(parcel?.hasGeometry?.['@id'])} />
                                <Stack direction={'column'} spacing={1}>
                                    <Typography
                                        variant="subtitle2"
                                        color={problemFor('hasGeometry.asWKT') ? 'error' : undefined}
                                    >
                                        Parcel boundary{isReq('hasGeometry.asWKT') ? ' *' : ''}
                                    </Typography>
                                    {showErrors && fieldEmpty('hasGeometry.asWKT') && (
                                        <Typography variant="caption" color="error">
                                            Draw the parcel boundary on the map.
                                        </Typography>
                                    )}
                                    <WKTPolygonMap
                                        value={parcel?.hasGeometry?.asWKT ?? ''}
                                        onChange={handleGeometryChange}
                                        error={problems['hasGeometry.asWKT']}
                                        readOnly={!canEdit}
                                        center={centre}
                                    />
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
                        <Button
                            variant="outlined"
                            startIcon={<InsertDriveFileIcon />}
                            loading={notebookLoading}
                            loadingPosition="start"
                            disabled={!id || !session?.user?.token}
                            onClick={async () => {
                                if (!session?.user?.token || !id) return;
                                const token = session.user.token;
                                setNotebookLoading(true);
                                try {
                                    // No empty notebooks: count the parcel's records first, as the Field notebook page does.
                                    const sections = Object.values(FIELD_NOTEBOOK_SECTIONS);
                                    const counts = await Promise.all(
                                        sections.map((section) => countRecords(token, section, id, null, null)),
                                    );
                                    if (counts.every((c) => c === 0)) {
                                        showSnackbar(
                                            'info',
                                            'Nothing to report: this parcel has no irrigation, fertilisation, pesticide or observation records yet.',
                                        );
                                        return;
                                    }
                                    await generateFieldNotebook(token, { parcel_id: id }, null);
                                } catch (e) {
                                    showSnackbar('error', failureMessage("Couldn't make the field notebook.", e));
                                } finally {
                                    setNotebookLoading(false);
                                }
                            }}
                        >
                            Download field notebook
                        </Button>
                    </SaveBar>
                    <DeleteSection
                        thing="parcel"
                        name={parcel?.identifier || undefined}
                        consequence={deleteConsequence('parcel')}
                        onConfirm={handleDelete}
                        canDelete={canDelete && !editLoading}
                        busy={deleteLoading}
                    />
                </Box>
            )}
        </>
    );
};

export default FarmParcelPage;
