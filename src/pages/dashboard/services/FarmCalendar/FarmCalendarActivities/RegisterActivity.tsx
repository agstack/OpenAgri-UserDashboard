import { FarmCalendarActivityTypeModel } from '@models/FarmCalendarActivityType';
import {
    BaseActivityModel,
    AddRawMaterialOperationModel,
    AnimalActivityModel,
    AnimalLactatingActivityModel,
    CompostOperationModel,
    CompostTurningOperationModel,
    CropGrowthStageObservationModel,
    CropProtectionOperationModel,
    CropStressIndicatorObservationModel,
    DiseaseDetectionModel,
    FertilizationOperationModel,
    GenericActivityModel,
    GenericAlertModel,
    GenericObservationModel,
    IrrigationOperationModel,
    SprayingRecommendationModel,
    VigorEstimationModel,
    YieldPredictionModel,
    CropPlantingActivityModel,
    CropHarvestActivityModel,
    StartCultivationActivityModel,
    EndCultivationActivityModel,
} from '@models/FarmCalendarActivities';
import { Box, Typography } from '@mui/material';
import { activityModelFactory } from '@utils/activityModelFactory';
import { useEffect, useMemo, useState } from 'react';
import ActivityDynamicCRUDActions from '@components/dashboard/services/FarmCalendar/ActivityDynamicCRUDActions/ActivityDynamicCRUDActions';
import ActivityTypePicker from '@components/dashboard/services/FarmCalendar/ActivityTypePicker/ActivityTypePicker';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import useFetch from '@hooks/useFetch';
import useSnackbar from '@hooks/useSnackbar';
import { ServiceContextType } from '@layouts/services/FarmCalendarLayout';

const ActivityFormComponentMap: { [key: string]: React.FC<any> } = {
    AddRawMaterialOperation: (props) => <ActivityDynamicCRUDActions<AddRawMaterialOperationModel> {...props} />,
    CompostOperation: (props) => <ActivityDynamicCRUDActions<CompostOperationModel> {...props} />,
    CompostTurningOperation: (props) => <ActivityDynamicCRUDActions<CompostTurningOperationModel> {...props} />,
    CropGrowthStageObservation: (props) => <ActivityDynamicCRUDActions<CropGrowthStageObservationModel> {...props} />,
    CropProtectionOperation: (props) => <ActivityDynamicCRUDActions<CropProtectionOperationModel> {...props} />,
    CropStressIndicatorObservation: (props) => (
        <ActivityDynamicCRUDActions<CropStressIndicatorObservationModel> {...props} />
    ),
    DiseaseDetection: (props) => <ActivityDynamicCRUDActions<DiseaseDetectionModel> {...props} />,
    FertilizationOperation: (props) => <ActivityDynamicCRUDActions<FertilizationOperationModel> {...props} />,
    FarmCalendarActivity: (props) => <ActivityDynamicCRUDActions<GenericActivityModel> {...props} />,
    Alert: (props) => <ActivityDynamicCRUDActions<GenericAlertModel> {...props} />,
    Observation: (props) => <ActivityDynamicCRUDActions<GenericObservationModel> {...props} />,
    IrrigationOperation: (props) => <ActivityDynamicCRUDActions<IrrigationOperationModel> {...props} />,
    SprayingRecommendation: (props) => <ActivityDynamicCRUDActions<SprayingRecommendationModel> {...props} />,
    VigorEstimation: (props) => <ActivityDynamicCRUDActions<VigorEstimationModel> {...props} />,
    YieldPrediction: (props) => <ActivityDynamicCRUDActions<YieldPredictionModel> {...props} />,
    AnimalActivity: (props) => <ActivityDynamicCRUDActions<AnimalActivityModel> {...props} />,
    AnimalLactatingActivity: (props) => <ActivityDynamicCRUDActions<AnimalLactatingActivityModel> {...props} />,
    CropPlantingActivity: (props) => <ActivityDynamicCRUDActions<CropPlantingActivityModel> {...props} />,
    CropHarvestActivity: (props) => <ActivityDynamicCRUDActions<CropHarvestActivityModel> {...props} />,
    StartCultivationActivity: (props) => <ActivityDynamicCRUDActions<StartCultivationActivityModel> {...props} />,
    EndCultivationActivity: (props) => <ActivityDynamicCRUDActions<EndCultivationActivityModel> {...props} />,
};
interface LocationState {
    activityTypes?: FarmCalendarActivityTypeModel[];
    /** Chosen in advance, e.g. "Log start of cultivation" on a crop page: the type's ID, the part after the last colon. */
    activityTypeId?: string;
    cropId?: string;
    parcelId?: string;
}

const RegisterCalendarActivityPage = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { showSnackbar } = useSnackbar();

    const state = location.state as LocationState;
    // Opened from a link or after a reload there are no types in the page state: fetch them.
    const { fetchData: fetchTypes, response: fetchedTypes } = useFetch<FarmCalendarActivityTypeModel[]>(
        'proxy/farmcalendar/api/v1/FarmCalendarActivityTypes/?format=json',
        { method: 'GET' },
    );
    useEffect(() => {
        if (!state?.activityTypes) fetchTypes();
    }, []);
    const activityTypes = useMemo(
        () =>
            [...(state?.activityTypes ?? (Array.isArray(fetchedTypes) ? fetchedTypes : []))].sort((a, b) =>
                (a.name ?? '').localeCompare(b.name ?? ''),
            ),
        [state?.activityTypes, fetchedTypes],
    );

    const [selectedActivityType, setSelectedActivityType] = useState<string>('');
    const idOf = (typeRef: string) => typeRef.split(':').pop() ?? '';

    // A type chosen in advance is matched by its ID once the types are here.
    useEffect(() => {
        if (!state?.activityTypeId || selectedActivityType) return;
        const match = activityTypes.find((type) => idOf(type['@id'] ?? '') === state.activityTypeId);
        if (match) setSelectedActivityType(match['@id']);
    }, [activityTypes]); // eslint-disable-line react-hooks/exhaustive-deps
    const [api, setAPI] = useState<string>('');

    const [activityData, setActivityData] = useState<BaseActivityModel | null>(null);

    const { fetchData, loading, response, error } = useFetch<any>(api ? `proxy/farmcalendar${api}` : '', {
        method: 'POST',
    });

    useEffect(() => {
        if (selectedActivityType) {
            const selectedActivityTypeObject = activityTypes?.find((at) => at['@id'] === selectedActivityType);
            const api = selectedActivityTypeObject?.activity_endpoint ?? '';
            setAPI(api);

            const getEmptyModel = activityModelFactory[api];

            if (getEmptyModel && selectedActivityTypeObject) {
                const emptyModel = getEmptyModel(selectedActivityTypeObject['@id'].split(':')[3]);
                // Opened for one crop: start with that crop and its parcel filled in.
                if (state?.activityTypeId && idOf(selectedActivityType) === state.activityTypeId) {
                    const prefill = emptyModel as unknown as Record<string, { '@id': string } | undefined>;
                    if (state?.cropId && prefill.hasAgriCrop)
                        prefill.hasAgriCrop['@id'] = `urn:farmcalendar:FarmCrop:${state.cropId}`;
                    if (state?.parcelId && prefill.hasAgriParcel)
                        prefill.hasAgriParcel['@id'] = `urn:farmcalendar:Parcel:${state.parcelId}`;
                }
                setActivityData(emptyModel);
            } else {
                console.warn(`No empty model factory found for endpoint: ${api}`);
                setActivityData(null);
            }
        } else {
            setActivityData(null);
        }
    }, [selectedActivityType, activityTypes]);

    const handlePost = (activityToSave: BaseActivityModel) => {
        console.log({ body: activityToSave });
        fetchData({ body: activityToSave });
    };

    useEffect(() => {
        if (error) showSnackbar('error', `Couldn't add the activity. ${error?.message ?? ''}`);
    }, [error]);

    useEffect(() => {
        if (response) {
            showSnackbar('success', 'Activity added.');
            navigate('/farm-calendar');
        }
    }, [response]);

    const { actions } = useOutletContext<ServiceContextType>();
    const canEdit = actions.includes('add');

    const renderForm = () => {
        if (!activityData) return null;

        const activityType = activityData['@type'];
        const FormComponent = ActivityFormComponentMap[activityType];

        if (!FormComponent) {
            return <Typography color="error">Unknown activity type: {activityType}</Typography>;
        }

        return (
            <FormComponent
                // A new form for each type: two types can share a form (e.g. two types of your own),
                // and the form keeps what it was first given, so it would save the type picked first.
                key={activityData.activityType['@id']}
                activity={activityData}
                activityTypes={activityTypes}
                onAdd={handlePost}
                loading={loading}
                canEdit={canEdit}
            />
        );
    };

    return (
        <>
            <Box display={'flex'} flexDirection={'column'} gap={2}>
                <Typography variant={'h4'} component="h1">
                    Log activity
                </Typography>

                <ActivityTypePicker
                    types={activityTypes}
                    value={selectedActivityType}
                    onChange={setSelectedActivityType}
                />

                {activityData && renderForm()}
            </Box>
        </>
    );
};

export default RegisterCalendarActivityPage;
