import { Box, Button, Checkbox, FormControlLabel, Stack, TextField, Typography } from '@mui/material';
import { DateTimePicker } from '@mui/x-date-pickers';
import dayjs, { Dayjs } from 'dayjs';
import { AddFarmParcelProps } from './AddFarmParcel.types';
import { useEffect, useState } from 'react';
import { FarmParcelModel } from '@models/FarmParcel';
import GenericSelect from '@components/shared/GenericSelect/GenericSelect';
import { FarmModel } from '@models/Farm';
import AddIcon from '@mui/icons-material/Add';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import WKTPolygonMap from '@components/shared/WKTPolygonMap/WKTPolygonMap';
import ParcelAreaField from '@components/shared/ParcelAreaField/ParcelAreaField';
import { wktFirstLatLong } from '@utils/wktPolygon';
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
} from '../parcelFields';

const emptyParcel = (): FarmParcelModel => ({
    '@type': '',
    '@id': '',
    status: 0,
    deleted_at: null,
    created_at: '',
    updated_at: '',
    identifier: '',
    description: '',
    validFrom: '',
    validTo: '',
    area: '',
    hasIrrigationFlow: '',
    category: '',
    inRegion: '',
    hasToponym: '',
    isNitroArea: false,
    isNatura2000Area: false,
    isPdopgArea: false,
    isIrrigated: false,
    isCultivatedInLevels: false,
    isGroundSlope: false,
    depiction: null,
    hasGeometry: {
        '@id': '',
        '@type': '',
        asWKT: '',
    },
    location: {
        '@id': '',
        '@type': '',
        lat: null,
        long: null,
    },
    hasAgriCrop: [],
    farm: {
        '@type': 'Farm',
        '@id': '',
    },
});

/** Valid from starts today; valid to stays empty, so a new parcel is not already expired. */
const initialDates = (): ParcelDates => ({ validFrom: dayjs(), validTo: null });

const AddFarmParcel: React.FC<AddFarmParcelProps> = ({ onAction }) => {
    const [selectedFarm, setSelectedFarm] = useState<string>('');
    const [formData, setFormData] = useState<FarmParcelModel>(emptyParcel);
    // Dates and coordinates are kept as typed, so half-typed or wrong input can be pointed out instead of lost.
    const [dates, setDates] = useState<ParcelDates>(initialDates);
    const [coords, setCoords] = useState<Coordinates>({ lat: '', long: '' });
    // "Required." shows only after the first save attempt; format and range problems show while typing.
    const [showErrors, setShowErrors] = useState(false);
    // The validity dates, region and toponym are optional when Farm Calendar allows it; older versions need them.
    const detailsOptional = useParcelDetailsOptional();
    const requiredKeys = requiredParcelKeys(detailsOptional);
    const isReq = (key: ParcelFieldKey) => requiredKeys.has(key);

    const { fetchData, response, error, loading } = useFetch<FarmParcelModel>(
        `proxy/farmcalendar/api/v1/FarmParcels/`,
        {
            method: 'POST',
        },
    );

    const { showSnackbar } = useSnackbar();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        const checked = (e.target as HTMLInputElement).checked;

        if (name === 'location.lat' || name === 'location.long') {
            setCoords((prev) => ({ ...prev, [name === 'location.lat' ? 'lat' : 'long']: value }));
            return;
        }

        setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };

    const handleValidDateChange = (fieldName: keyof ParcelDates) => (val: Dayjs | null) => {
        setDates((prev) => ({ ...prev, [fieldName]: val }));
    };

    const handleGeometryChange = (wkt: string) => {
        const coord = wktFirstLatLong(wkt);
        setFormData((prev) => ({ ...prev, hasGeometry: { ...prev.hasGeometry, asWKT: wkt } }));
        if (coord) setCoords({ lat: coordinateText(coord.lat), long: coordinateText(coord.long) });
    };

    const fieldEmpty = (key: ParcelFieldKey): boolean => {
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
                return !formData.hasGeometry?.asWKT?.trim();
            default:
                return Boolean(requiredProblem(formData[key]));
        }
    };

    const { validFrom, validTo } = dates;
    const problems = parcelProblems(formData, dates, coords);

    const hasProblems = Array.from(requiredKeys).some(fieldEmpty) || Object.keys(problems).length > 0;

    const problemFor = (key: ParcelFieldKey) =>
        (showErrors && isReq(key) && fieldEmpty(key) ? 'Required.' : undefined) ?? problems[key];

    const validation = (key: ParcelFieldKey) => {
        const problem = problemFor(key);
        return { required: isReq(key), error: Boolean(problem), helperText: problem };
    };

    const textProps = (key: Exclude<ParcelFieldKey, 'farm' | 'validFrom' | 'validTo' | 'hasGeometry.asWKT'>) => ({
        name: key,
        value: key === 'location.lat' ? coords.lat : key === 'location.long' ? coords.long : (formData[key] ?? ''),
        onChange: handleChange,
        ...validation(key),
    });

    // Text inputs with a decimal keyboard: a number input would hide what was typed when it is not a number.
    const decimalInput = { htmlInput: { inputMode: 'decimal' as const } };

    const handlePost = () => {
        setShowErrors(true);
        if (hasProblems) {
            showSnackbar('error', 'Check the highlighted fields.');
            setTimeout(
                () => document.querySelector('.Mui-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
                50,
            );
            return;
        }

        fetchData({
            body: {
                ...formData,
                // Not sent: Farm Calendar makes a new parcel Active.
                status: undefined,
                validFrom: validFrom?.toISOString() ?? null,
                validTo: validTo?.toISOString() ?? null,
                area: normaliseNumber(formData.area),
                hasIrrigationFlow: normaliseNumber(formData.hasIrrigationFlow) || null,
                depiction: formData.depiction?.trim() || null,
                location: {
                    ...formData.location,
                    lat: normaliseNumber(coords.lat),
                    long: normaliseNumber(coords.long),
                },
                farm: { '@type': 'Farm', '@id': `urn:farmcalendar:Farm:${selectedFarm}` },
            },
        });
    };

    useEffect(() => {
        if (response) {
            setFormData(emptyParcel());
            setSelectedFarm('');
            setDates(initialDates());
            setCoords({ lat: '', long: '' });
            setShowErrors(false);
            onAction?.();
            showSnackbar('success', 'Parcel added.');
        }
    }, [response]);

    useEffect(() => {
        if (error) {
            showSnackbar('error', failureMessage("Couldn't add the parcel.", error));
        }
    }, [error]);

    const centre = {
        lat: coords.lat.trim() && !problems['location.lat'] ? Number(normaliseNumber(coords.lat)) : null,
        long: coords.long.trim() && !problems['location.long'] ? Number(normaliseNumber(coords.long)) : null,
    };

    return (
        <>
            <Box display={'flex'} flexDirection={'column'} gap={2}>
                <Stack direction={'column'} spacing={2}>
                    {
                        <GenericSelect<FarmModel>
                            endpoint="proxy/farmcalendar/api/v1/Farm/?format=json"
                            label="Selected farm"
                            {...validation('farm')}
                            selectedValue={selectedFarm}
                            setSelectedValue={setSelectedFarm}
                            getOptionLabel={(item) => `${item.name}`}
                            getOptionValue={(item) => item['@id'].split(':')[3]}
                        ></GenericSelect>
                    }
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                        <TextField fullWidth margin="normal" label="Parcel identifier" {...textProps('identifier')} />
                        <TextField fullWidth margin="normal" label="Parcel type" {...textProps('category')} />
                    </Stack>
                    <TextField
                        fullWidth
                        margin="normal"
                        multiline
                        rows={3}
                        label="Parcel description"
                        name="description"
                        value={formData.description ?? ''}
                        onChange={handleChange}
                    />
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                        <Box flex={1} width={'100%'}>
                            <DateTimePicker
                                label="Valid from"
                                value={validFrom}
                                onChange={handleValidDateChange('validFrom')}
                                slotProps={{
                                    field: { clearable: detailsOptional },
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
                                label="Valid to"
                                value={validTo}
                                onChange={handleValidDateChange('validTo')}
                                slotProps={{
                                    field: { clearable: detailsOptional },
                                    textField: {
                                        fullWidth: true,
                                        margin: 'normal',
                                        ...validation('validTo'),
                                        helperText:
                                            problemFor('validTo') ?? (detailsOptional ? OPEN_ENDED_HINT : undefined),
                                    },
                                }}
                            />
                        </Box>
                    </Stack>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                        <TextField fullWidth margin="normal" label="Region" {...textProps('inRegion')} />
                        <TextField fullWidth margin="normal" label="Toponym" {...textProps('hasToponym')} />
                    </Stack>
                    <Stack flexWrap={'wrap'} direction={'row'} spacing={3} alignItems="center">
                        <FormControlLabel
                            control={
                                <Checkbox name="isNitroArea" checked={!!formData.isNitroArea} onChange={handleChange} />
                            }
                            label="Nitro area"
                        />
                        <FormControlLabel
                            control={
                                <Checkbox
                                    name="isNatura2000Area"
                                    checked={!!formData.isNatura2000Area}
                                    onChange={handleChange}
                                />
                            }
                            label="Natura 2000 area"
                        />
                        <FormControlLabel
                            control={
                                <Checkbox name="isPdopgArea" checked={!!formData.isPdopgArea} onChange={handleChange} />
                            }
                            label="PDOPG area"
                        />
                        <FormControlLabel
                            control={
                                <Checkbox name="isIrrigated" checked={!!formData.isIrrigated} onChange={handleChange} />
                            }
                            label="Irrigated"
                        />
                        <FormControlLabel
                            control={
                                <Checkbox
                                    name="isCultivatedInLevels"
                                    checked={!!formData.isCultivatedInLevels}
                                    onChange={handleChange}
                                />
                            }
                            label="Cultivated in levels"
                        />
                        <FormControlLabel
                            control={
                                <Checkbox
                                    name="isGroundSlope"
                                    checked={!!formData.isGroundSlope}
                                    onChange={handleChange}
                                />
                            }
                            label="Ground slope"
                        />
                    </Stack>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                        <ParcelAreaField
                            value={formData.area ?? ''}
                            onChange={(area) => setFormData((prev) => ({ ...prev, area }))}
                            boundaryWkt={formData.hasGeometry?.asWKT ?? ''}
                            {...validation('area')}
                        />
                        <TextField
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
                        fullWidth
                        margin="normal"
                        label="Irrigation flow (units)"
                        slotProps={decimalInput}
                        {...textProps('hasIrrigationFlow')}
                    />
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                        <TextField
                            fullWidth
                            margin="normal"
                            label="Latitude"
                            slotProps={decimalInput}
                            {...textProps('location.lat')}
                        />
                        <TextField
                            fullWidth
                            margin="normal"
                            label="Longitude"
                            slotProps={decimalInput}
                            {...textProps('location.long')}
                        />
                    </Stack>
                    <Stack direction={'column'} spacing={1}>
                        <Typography variant="subtitle2" color={problemFor('hasGeometry.asWKT') ? 'error' : undefined}>
                            Parcel boundary{isReq('hasGeometry.asWKT') ? ' *' : ''}
                        </Typography>
                        {showErrors && fieldEmpty('hasGeometry.asWKT') && (
                            <Typography variant="caption" color="error">
                                Draw the parcel boundary on the map.
                            </Typography>
                        )}
                        <WKTPolygonMap
                            value={formData.hasGeometry?.asWKT ?? ''}
                            onChange={handleGeometryChange}
                            error={problems['hasGeometry.asWKT']}
                            center={centre}
                        />
                    </Stack>
                </Stack>

                <Box sx={{ display: 'flex', gap: 2 }}>
                    <Button
                        variant="contained"
                        color="primary"
                        startIcon={<AddIcon />}
                        loading={loading}
                        loadingPosition="start"
                        onClick={handlePost}
                    >
                        Add parcel
                    </Button>
                </Box>
            </Box>
        </>
    );
};

export default AddFarmParcel;
