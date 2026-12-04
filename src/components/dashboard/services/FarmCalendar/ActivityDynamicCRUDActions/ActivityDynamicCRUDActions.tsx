import { AddRawMaterialOperationModel, BaseActivityModel, GenericAlertOptions, IrrigationOperationOptions } from "@models/FarmCalendarActivities";
import { ActivityDynamicCRUDActionsProps } from "./ActivityDynamicCRUDActions.types";
import { Box, Button, Card, CardContent, IconButton, List, ListItem, ListItemButton, ListItemText, MenuItem, Stack, TextField, Typography } from "@mui/material";
import dayjs, { Dayjs } from "dayjs";
import { useEffect, useRef, useState } from "react";
import { DateTimePicker } from "@mui/x-date-pickers";
import GenericSelect from "@components/shared/GenericSelect/GenericSelect";
import { FarmParcelModel } from "@models/FarmParcel";
import { FarmCropModel } from "@models/FarmCrop";
import { FarmAnimalModel } from "@models/FarmAnimalModel";

import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';
import { DeleteSection } from "@components/shared/DetailPage/DetailPage";
import { AgriculturalMachine } from "@models/AgriculturalMachine";
import { PesticideModel } from "@models/Pesticide";
import { FertilizerModel } from "@models/Fertilizer";

import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import { FarmCalendarActivityModel } from "@models/FarmCalendarActivity";
import useFetch from "@hooks/useFetch";
import { useNavigate } from "react-router-dom";
import { useSession } from "@contexts/SessionContext";
import { useNotify } from "@contexts/NotificationContext";
import SearchableSelect from "@components/shared/SearchableSelect/SearchableSelect";
import UnitField from "@components/shared/UnitField/UnitField";
import { capitalise } from "@utils/text";
import { maxLengthProblem, numberProblem, type NumberRules } from "@utils/formValidation";

const REQUIRED_KEYS_BY_TYPE: Record<string, Set<string>> = {
    AddRawMaterialOperation: new Set([
        'title', 'responsibleAgent', 'hasStartDatetime', 'operatedOn', 'hasCompostMaterial',
    ]),
    CompostOperation: new Set([
        'title', 'responsibleAgent', 'hasStartDatetime', 'isOperatedOn',
    ]),
    CompostTurningOperation: new Set([
        'title', 'responsibleAgent', 'hasStartDatetime', 'operatedOn',
    ]),
    CropGrowthStageObservation: new Set([
        'title', 'phenomenonTime', 'madeBySensor.name', 'hasAgriCrop',
        'hasResult.hasValue', 'hasResult.unit', 'observedProperty',
    ]),
    CropProtectionOperation: new Set([
        'title', 'responsibleAgent', 'hasStartDatetime', 'operatedOn',
        'hasAppliedAmount.numericValue', 'hasAppliedAmount.unit', 'usesPesticide',
    ]),
    CropStressIndicatorObservation: new Set([
        'title', 'phenomenonTime', 'madeBySensor.name', 'hasAgriCrop',
        'hasResult.hasValue', 'hasResult.unit', 'observedProperty',
    ]),
    DiseaseDetection: new Set([
        'title', 'phenomenonTime', 'madeBySensor.name', 'hasArea',
        'hasResult.hasValue', 'hasResult.unit', 'observedProperty',
    ]),
    FertilizationOperation: new Set([
        'title', 'responsibleAgent', 'hasStartDatetime', 'operatedOn',
        'hasAppliedAmount.numericValue', 'hasAppliedAmount.unit',
        'hasApplicationMethod', 'usesFertilizer',
    ]),
    FarmCalendarActivity: new Set([
        'title', 'responsibleAgent', 'hasStartDatetime',
    ]),
    Alert: new Set([
        'title', 'validFrom', 'validTo', 'relatedObservation', 'severity',
    ]),
    Observation: new Set([
        'title', 'phenomenonTime', 'madeBySensor.name',
        'hasResult.hasValue', 'hasResult.unit', 'observedProperty',
    ]),
    IrrigationOperation: new Set([
        'title', 'responsibleAgent', 'hasStartDatetime', 'operatedOn',
        'hasAppliedAmount.numericValue', 'hasAppliedAmount.unit', 'usesIrrigationSystem',
    ]),
    SprayingRecommendation: new Set([
        'title', 'phenomenonTime', 'madeBySensor.name', 'hasArea',
        'hasResult.hasValue', 'hasResult.unit', 'observedProperty', 'usesPesticide',
    ]),
    VigorEstimation: new Set([
        'title', 'phenomenonTime', 'madeBySensor.name', 'hasArea',
        'hasResult.hasValue', 'hasResult.unit', 'observedProperty',
    ]),
    YieldPrediction: new Set([
        'title', 'phenomenonTime', 'madeBySensor.name', 'hasArea',
        'hasResult.hasValue', 'hasResult.unit', 'observedProperty',
    ]),
    AnimalActivity: new Set([
        'title', 'responsibleAgent', 'hasStartDatetime', 'hasAnimal',
    ]),
    AnimalLactatingActivity: new Set([
        'title', 'responsibleAgent', 'hasStartDatetime', 'hasAnimal',
        'hasDaysInMilk', 'hasLactationNumber', 'hasControl',
        'hasTotalMilkYield.hasValue', 'hasTotalMilkYield.unit',
        'hasMilkYield.hasValue', 'hasMilkYield.unit',
        'hasRCS.hasValue', 'hasRCS.unit',
        'hasUrea.hasValue', 'hasUrea.unit',
        'hasFat.hasValue', 'hasFat.unit',
        'hasProtein.hasValue', 'hasProtein.unit',
        'hasDryMatter.hasValue', 'hasDryMatter.unit',
    ]),
    CropPlantingActivity: new Set([
        'title', 'responsibleAgent', 'hasStartDatetime', 'hasAgriCrop',
        'hasAppliedAmount.numericValue', 'hasAppliedAmount.unit',
    ]),
    CropHarvestActivity: new Set([
        'title', 'responsibleAgent', 'hasStartDatetime', 'hasAgriCrop',
        'productionAmount.hasValue', 'productionAmount.unit',
    ]),
    StartCultivationActivity: new Set([
        'title', 'hasStartDatetime', 'hasAgriCrop',
    ]),
    EndCultivationActivity: new Set([
        'title', 'hasStartDatetime', 'hasAgriCrop',
    ]),
};

/** Date fields that end what another one starts, keyed by the start: Start/End, and Valid from/Valid to on alerts. */
const END_OF: Record<string, string> = { hasStartDatetime: 'hasEndDatetime', validFrom: 'validTo' };

/** Amounts are DecimalField(max_digits=10, decimal_places=2) in Farm Calendar: 0 up to 99,999,999.99. */
const AMOUNT_RULES: NumberRules = { min: 0, decimals: 2, maxDigits: 10 };

/** The measurements of a lactating animal, each a value (an amount) with its unit. */
const MEASUREMENTS: { key: string; label: string }[] = [
    { key: 'hasTotalMilkYield', label: 'Total milk yield' },
    { key: 'hasMilkYield', label: 'Milk yield' },
    { key: 'hasRCS', label: 'RCS' },
    { key: 'hasUrea', label: 'Urea' },
    { key: 'hasFat', label: 'Fat' },
    { key: 'hasProtein', label: 'Protein' },
    { key: 'hasDryMatter', label: 'Dry matter' },
];

/** Numbers as Farm Calendar stores them; days in milk and the lactation number are whole numbers of up to 8 digits. */
const NUMBER_RULES: Record<string, NumberRules> = {
    'hasAppliedAmount.numericValue': AMOUNT_RULES,
    'productionAmount.hasValue': AMOUNT_RULES,
    hasDaysInMilk: { min: 0, decimals: 0, maxDigits: 8 },
    hasLactationNumber: { min: 1, decimals: 0, maxDigits: 8 },
    ...Object.fromEntries(MEASUREMENTS.map(m => [`${m.key}.hasValue`, AMOUNT_RULES])),
};

/** Most characters per text field: the length of its column in Farm Calendar. */
const MAX_LENGTHS: Record<string, number> = {
    title: 200,
    'madeBySensor.name': 255,
    'hasResult.hasValue': 255,
    'hasResult.unit': 255,
    observedProperty: 255,
    hasApplicationMethod: 255,
    'hasAppliedAmount.unit': 255,
    'productionAmount.unit': 255,
    hasControl: 255,
    ...Object.fromEntries(MEASUREMENTS.map(m => [`${m.key}.unit`, 255])),
};

type CompostMaterial = AddRawMaterialOperationModel['hasCompostMaterial'][number];

/** A field's value as the text it was typed as; a number left empty is NaN in the form. */
const asText = (value: unknown): string =>
    value === null || value === undefined || (typeof value === 'number' && Number.isNaN(value)) ? '' : String(value);

/**
 * What a number box shows: the value as stored, but empty for NaN. A number stays a number, so that
 * React doesn't overwrite what is being typed (e.g. "1.0" on the way to "1.05").
 */
const shownNumber = (value: unknown): string | number =>
    typeof value === 'number' ? (Number.isNaN(value) ? '' : value) : asText(value);

/** The value of a field by its name, which may be dotted, e.g. "hasResult.unit". */
const valueAt = (data: object, name: string): unknown =>
    name.split('.').reduce<unknown>((level, key) => (level as Record<string, unknown> | null | undefined)?.[key], data);

/**
 * The pile is sent as "urn:farmcalendar:CompostPile:<name>" and Farm Calendar keeps only what follows the
 * last colon, so a colon would cut the name short. The name may have up to 355 characters.
 */
const pileProblem = (pile: string): string | undefined =>
    pile.includes(':') ? "Can't contain a colon (:)." : maxLengthProblem(pile, 355);

/** What is wrong with a compost material: its name may have up to 100 characters, its unit 255. */
const materialProblems = (material: CompostMaterial) => ({
    typeName: maxLengthProblem(material.typeName, 100),
    numericValue: numberProblem(asText(material.quantityValue?.numericValue), AMOUNT_RULES),
    unit: maxLengthProblem(material.quantityValue?.unit, 255),
});

/** A stored date field, or null when it's empty or not a date (dayjs(undefined) would be "now"). */
const dateIn = (data: object, name: string): Dayjs | null => {
    const value = (data as Record<string, unknown>)[name];
    if (!value) return null;
    const date = dayjs(value as string);
    return date.isValid() ? date : null;
};

const ActivityDynamicCRUDActions = <T extends BaseActivityModel>({ activity, activityTypes, onAdd, onDelete, onSave, loading, canEdit, canDelete }: ActivityDynamicCRUDActionsProps<T>) => {
    const navigate = useNavigate();
    const { session } = useSession();
    const preselectedParcelId = session?.farm_parcel?.["@id"].split(':').pop() ?? '';

    const [formData, setFormData] = useState<T>(activity);
    const requiredKeys = REQUIRED_KEYS_BY_TYPE[formData['@type']] ?? new Set<string>();
    const isReq = (key: string) => requiredKeys.has(key);
    // Fields turn red only after a first save attempt, not while someone is still filling the form in.
    const [showErrors, setShowErrors] = useState(false);
    const notify = useNotify();
    const [selectedParcel, setSelectedParcel] = useState<string>(preselectedParcelId);
    const [selectedAgriCrop, setSelectedAgriCrop] = useState<string>('');
    const [selectedAgriMachines, setSelectedAgriMachines] = useState<string[]>([]);
    const [operatedOnCompostPile, setOperatedOnCompostPile] = useState<string>('');
    const [selectedPesticide, setSelectedPesticide] = useState<string>('');
    const [selectedFertilizer, setSelectedFertilizer] = useState<string>('');
    const [parentActivity, setParentActivity] = useState<string>('');
    const [severity, setSeverity] = useState<string>('');
    const [usesIrrigationSystem, setUsesIrrigationSystem] = useState<string>('');
    const [selectedAnimal, setSelectedAnimal] = useState<string>('');

    /** All calendar activities section start */
    const [allActivities, setAllActivities] = useState<FarmCalendarActivityModel[]>([]);
    const [allObservations, setAllObservations] = useState<FarmCalendarActivityModel[]>([]);

    const { fetchData: fetchDataAllActivities, response: responseAllActivities } = useFetch<FarmCalendarActivityModel[]>(
        `proxy/farmcalendar/api/v1/FarmCalendarActivities/?format=json`,
        {
            method: 'GET',
        }
    );

    const { fetchData: fetchDataAllObservations, response: responseAllObservations } = useFetch<FarmCalendarActivityModel[]>(
        `proxy/farmcalendar/api/v1/Observations/?format=json`,
        {
            method: 'GET',
        }
    );

    useEffect(() => {
        if (responseAllActivities) {
            setAllActivities(responseAllActivities);
        }
    }, [responseAllActivities])

    useEffect(() => {
        if (responseAllObservations) {
            setAllObservations(responseAllObservations);
        }
    }, [responseAllObservations])
    useEffect(() => {
        if (!('isPartOfActivity' in formData) || !selectedParcel) return;
        fetchDataAllActivities({ url: `proxy/farmcalendar/api/v1/FarmCalendarActivities/?format=json&parcel=${selectedParcel}` });
    }, [selectedParcel]);
    /** All calendar activities section end */

    /** Parcel-scoped machines section start */
    const [parcelMachines, setParcelMachines] = useState<AgriculturalMachine[]>([]);
    const prevParcelForMachines = useRef<string>('');

    const { fetchData: fetchParcelMachines, response: parcelMachinesResponse } = useFetch<AgriculturalMachine[]>(
        '',
        { method: 'GET' }
    );

    useEffect(() => {
        if (Array.isArray(parcelMachinesResponse)) {
            setParcelMachines(parcelMachinesResponse);
        }
    }, [parcelMachinesResponse]);

    useEffect(() => {
        if (!('usesAgriculturalMachinery' in formData)) return;
        const prev = prevParcelForMachines.current;
        prevParcelForMachines.current = selectedParcel;

        if (!selectedParcel) {
            setParcelMachines([]);
            if (prev) setSelectedAgriMachines([]);
            return;
        }
        // Clear saved selection only on user-initiated switch, not on hydration
        if (prev && prev !== selectedParcel) {
            setSelectedAgriMachines([]);
            setParcelMachines([]);
        }
        fetchParcelMachines({
            url: `proxy/farmcalendar/api/v1/AgriculturalMachines/?format=json&parcel=${selectedParcel}`
        });
    }, [selectedParcel]);
    /** Parcel-scoped machines section end */

    /** Parcel-scoped animals section start */
    const [parcelAnimals, setParcelAnimals] = useState<FarmAnimalModel[]>([]);
    const prevParcelForAnimals = useRef<string>('');

    const { fetchData: fetchParcelAnimals, response: parcelAnimalsResponse } = useFetch<FarmAnimalModel[]>(
        '',
        { method: 'GET' }
    );

    useEffect(() => {
        if (Array.isArray(parcelAnimalsResponse)) {
            setParcelAnimals(parcelAnimalsResponse);
        }
    }, [parcelAnimalsResponse]);

    useEffect(() => {
        if (!('hasAnimal' in formData)) return;
        const prev = prevParcelForAnimals.current;
        prevParcelForAnimals.current = selectedParcel;

        if (!selectedParcel) {
            setParcelAnimals([]);
            if (prev) setSelectedAnimal('');
            return;
        }
        if (prev && prev !== selectedParcel) {
            setSelectedAnimal('');
            setParcelAnimals([]);
        }
        fetchParcelAnimals({
            url: `proxy/farmcalendar/api/v1/FarmAnimals/?format=json&parcel=${selectedParcel}`
        });
    }, [selectedParcel]);
    /** Parcel-scoped animals section end */

    useEffect(() => {
        if ('relatedObservation' in formData) {
            fetchDataAllObservations();
        }

        let parcelID: string | undefined;
        if ('hasAgriParcel' in formData) {
            if (formData.hasAgriParcel)
                parcelID = (formData as any).hasAgriParcel["@id"];
        } else if ('operatedOn' in formData) {
            if (formData.operatedOn)
                parcelID = (formData as any).operatedOn["@id"];
        }
        if (parcelID) {
            const idParts = parcelID.split(':');
            setSelectedParcel(idParts[idParts.length - 1]);
        }

        let parentActivityID: string | undefined;
        if ('isPartOfActivity' in formData) {
            if (formData.isPartOfActivity)
                parentActivityID = (formData as any).isPartOfActivity["@id"];
        } else if ('relatedObservation' in formData) {
            if (formData.relatedObservation)
                parentActivityID = (formData as any).relatedObservation["@id"];
        }
        if (parentActivityID) {
            const idParts = parentActivityID.split(':');
            setParentActivity(idParts[idParts.length - 1]);
        }

        let cropID: string | undefined;
        if ('hasAgriCrop' in formData) {
            if (formData.hasAgriCrop)
                cropID = (formData as any).hasAgriCrop["@id"];
        }
        if (cropID) {
            const idParts = cropID.split(':');
            setSelectedAgriCrop(idParts[idParts.length - 1]);
        }

        let animalID: string | undefined;
        if ('hasAnimal' in formData) {
            if ((formData as any).hasAnimal)
                animalID = (formData as any).hasAnimal["@id"];
        }
        if (animalID) {
            const idParts = animalID.split(':');
            setSelectedAnimal(idParts[idParts.length - 1]);
        }

        let agriMachinesIDs: string[] | undefined;
        if ('usesAgriculturalMachinery' in formData) {
            if (formData.usesAgriculturalMachinery)
                agriMachinesIDs = (formData as any).usesAgriculturalMachinery.map((m: any) => { return m["@id"].split(':')[3] });
        }
        if (agriMachinesIDs) {
            setSelectedAgriMachines(agriMachinesIDs);
        }

        let operatedOnCompostPile: string | undefined;
        if ('isOperatedOn' in formData) {
            if (formData.isOperatedOn)
                operatedOnCompostPile = (formData as any).isOperatedOn["@id"];
        }
        if (operatedOnCompostPile) {
            const idParts = operatedOnCompostPile.split(':');
            setOperatedOnCompostPile(idParts[idParts.length - 1]);
        }

        let pesticideID: string | undefined;
        if ('usesPesticide' in formData) {
            if (formData.usesPesticide)
                pesticideID = (formData as any).usesPesticide["@id"];
        }
        if (pesticideID) {
            const idParts = pesticideID.split(':');
            setSelectedPesticide(idParts[idParts.length - 1]);
        }

        let fertilizerID: string | undefined;
        if ('usesFertilizer' in formData) {
            if (formData.usesFertilizer)
                fertilizerID = (formData as any).usesFertilizer["@id"];
        }
        if (fertilizerID) {
            const idParts = fertilizerID.split(':');
            setSelectedFertilizer(idParts[idParts.length - 1]);
        }

        let severity: string | undefined;
        if ('severity' in formData) {
            if (formData.severity)
                severity = (formData as any).severity;
        }
        if (severity) {
            setSeverity(severity);
        }

        let usesIrrigationSystem: string | undefined;
        if ('usesIrrigationSystem' in formData) {
            if (formData.usesIrrigationSystem)
                usesIrrigationSystem = (formData as any).usesIrrigationSystem;
        }
        if (usesIrrigationSystem) {
            setUsesIrrigationSystem(usesIrrigationSystem);
        }
    }, []);

    /** -------------------------------------------------------------------------- */

    /** Field change handlers start */
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const keys = name.split('.');

        setFormData(prev => {
            const newState = JSON.parse(JSON.stringify(prev)) as T;

            let currentLevel: any = newState;
            try {
                for (let i = 0; i < keys.length - 1; i++) {
                    currentLevel = currentLevel[keys[i]];
                }
                const finalKey = keys[keys.length - 1];
                const isNumeric = typeof currentLevel[finalKey] === 'number';
                currentLevel[finalKey] = isNumeric ? (value === '' ? NaN : Number(value)) : value;

            } catch (error) {
                console.error(`Error setting nested property "${name}":`, error);
                return prev;
            }
            return newState;
        });
    };

    const handleDateChange = (newValue: Dayjs | null, fieldName: string) => {
        // A half-typed date isn't a date yet: keep the last complete one until the typing is done.
        if (newValue && !newValue.isValid()) return;
        setFormData(prev => {
            const next = { ...prev, [fieldName]: newValue ? newValue.toISOString() : null } as T;
            // Moving the start moves the end by the same amount, so the activity keeps its length
            // (a new activity starts and ends at the same moment, so its end simply follows the start).
            // An empty end stays empty, and changing the end never moves the start.
            const endName = END_OF[fieldName];
            const end = endName ? dateIn(prev, endName) : null;
            if (!newValue || !end) return next;
            const start = dateIn(prev, fieldName);
            const movedEnd = start ? end.add(newValue.diff(start), 'millisecond') : end.isBefore(newValue) ? newValue : end;
            return { ...next, [endName]: movedEnd.toISOString() } as T;
        });
    };

    const handleOperatedOnCompostPile = (e: React.ChangeEvent<HTMLInputElement>) => {
        setOperatedOnCompostPile(e.target.value);
    }

    const handleAddCompostMaterial = () => {
        setFormData(prev => {
            if (!prev || !('hasCompostMaterial' in prev)) return prev;

            const newState = JSON.parse(JSON.stringify(prev)) as T & AddRawMaterialOperationModel;
            const newMaterial = {
                "@id": Date.now().toString(),
                "@type": '',
                typeName: '',
                quantityValue: {
                    "@id": '',
                    "@type": '',
                    unit: '',
                    numericValue: 0
                }
            };
            newState.hasCompostMaterial.push(newMaterial);

            return newState;
        });
    };

    const handleRemoveCompostMaterial = (itemId: string) => () => {
        setFormData(prev => {
            if (!prev || !('hasCompostMaterial' in prev)) return prev;

            const newState = JSON.parse(JSON.stringify(prev)) as T & AddRawMaterialOperationModel;
            newState.hasCompostMaterial = newState.hasCompostMaterial.filter(mat => mat['@id'] !== itemId);

            return newState;
        });
    };

    const handleCompostMaterialChange = (itemId: string) =>
        (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {

            const { name, value } = e.target;
            const keys = name.split('.');

            setFormData(prev => {
                if (!prev || !('hasCompostMaterial' in prev)) return prev;

                const newState = JSON.parse(JSON.stringify(prev)) as T & AddRawMaterialOperationModel;

                const materialToUpdate = newState.hasCompostMaterial.find(mat => mat['@id'] === itemId);
                if (!materialToUpdate) return prev;

                let currentLevel: any = materialToUpdate;
                try {
                    for (let i = 0; i < keys.length - 1; i++) {
                        currentLevel = currentLevel[keys[i]];
                    }

                    const finalKey = keys[keys.length - 1];

                    const isNumeric = typeof currentLevel[finalKey] === 'number';
                    currentLevel[finalKey] = isNumeric ? (value === '' ? NaN : Number(value)) : value;

                } catch (error) {
                    console.error(`Error setting nested property "${name}" on item ${itemId}:`, error);
                    return prev;
                }

                return newState;
            });
        };
    /** Field change handlers end */

    /** -------------------------------------------------------------------------- */

    const isDateInvalid = (v: any) => !(v && dayjs(v).isValid());

    /** Whether the end that goes with this start is before it, to the minute (the fields show no seconds). */
    const endsBeforeStart = (startName: string) => {
        const start = dateIn(formData, startName);
        const end = dateIn(formData, END_OF[startName]);
        return !!start && !!end && end.isBefore(start, 'minute');
    };
    const datesOutOfOrder = canEdit && Object.keys(END_OF).some((startName) => startName in formData && endsBeforeStart(startName));

    /** The earliest end the picker offers: the start's minute. */
    const earliestEnd = (startName: string) => (canEdit ? dateIn(formData, startName)?.startOf('minute') : undefined);

    /** Whether a field has a value; a number left empty is NaN, which doesn't count. */
    const filled = (name: string) => Boolean(asText(valueAt(formData, name)).trim());

    /** What is wrong with a field's value (too long, not a number, out of range), whether it is required or not. */
    const valueProblem = (name: string): string | undefined => {
        if (!(name.split('.')[0] in formData)) return undefined;
        const text = asText(valueAt(formData, name));
        if (name in NUMBER_RULES) return numberProblem(text, NUMBER_RULES[name]);
        if (name in MAX_LENGTHS) return maxLengthProblem(text, MAX_LENGTHS[name]);
        return undefined;
    };

    /** Once saving was tried: whether the field is marked red (empty though required, or wrong) and what is wrong. */
    const fieldError = (name: string) => showErrors && ((isReq(name) && !filled(name)) || Boolean(valueProblem(name)));
    const fieldMessage = (name: string) => (showErrors ? valueProblem(name) : undefined);

    const compostMaterials = (): CompostMaterial[] =>
        ((formData as unknown as Record<string, unknown>).hasCompostMaterial as CompostMaterial[] | undefined) ?? [];

    const hasWrongValues = [...Object.keys(NUMBER_RULES), ...Object.keys(MAX_LENGTHS)].some(name => valueProblem(name))
        || ('isOperatedOn' in formData && Boolean(pileProblem(operatedOnCompostPile)))
        || compostMaterials().some(material => Object.values(materialProblems(material)).some(Boolean));

    /** Field rendering helpers start */
    const renderDateFields = () => {
        return (
            <>
                {'hasStartDatetime' in formData && (
                    <DateTimePicker
                        readOnly={!canEdit}
                        label="Start"
                        value={dayjs(formData.hasStartDatetime as string | Date | null)}
                        onChange={(val) => handleDateChange(val, 'hasStartDatetime')}
                        slotProps={{
                            textField: {
                                required: isReq('hasStartDatetime'),
                                error: showErrors && (isReq('hasStartDatetime') && isDateInvalid(formData.hasStartDatetime)),
                            },
                        }}
                    />
                )}
                {'phenomenonTime' in formData && (
                    <DateTimePicker
                        readOnly={!canEdit}
                        label="Observed at"
                        value={dayjs(formData.phenomenonTime as string | Date | null)}
                        onChange={(val) => handleDateChange(val, 'phenomenonTime')}
                        slotProps={{
                            textField: {
                                required: isReq('phenomenonTime'),
                                error: showErrors && (isReq('phenomenonTime') && isDateInvalid(formData.phenomenonTime)),
                            },
                        }}
                    />
                )}
                {'validFrom' in formData && (
                    <DateTimePicker
                        readOnly={!canEdit}
                        label="Valid from"
                        value={dayjs(formData.validFrom as string | Date | null)}
                        onChange={(val) => handleDateChange(val, 'validFrom')}
                        slotProps={{
                            textField: {
                                required: isReq('validFrom'),
                                error: showErrors && (isReq('validFrom') && isDateInvalid(formData.validFrom)),
                            },
                        }}
                    />
                )}
                {'hasEndDatetime' in formData && (
                    <DateTimePicker
                        readOnly={!canEdit}
                        label="End"
                        value={dayjs(formData.hasEndDatetime as string | Date | null)}
                        minDateTime={earliestEnd('hasStartDatetime')}
                        onChange={(val) => handleDateChange(val, 'hasEndDatetime')}
                        slotProps={{
                            textField: {
                                // Undefined lets the picker mark a half-typed date itself.
                                error: (canEdit && endsBeforeStart('hasStartDatetime')) || undefined,
                                helperText: canEdit && endsBeforeStart('hasStartDatetime') ? "Can't be before the start" : undefined,
                            },
                        }}
                    />
                )}
                {'validTo' in formData && (
                    <DateTimePicker
                        readOnly={!canEdit}
                        label="Valid to"
                        value={dayjs(formData.validTo as string | Date | null)}
                        minDateTime={earliestEnd('validFrom')}
                        onChange={(val) => handleDateChange(val, 'validTo')}
                        slotProps={{
                            textField: {
                                required: isReq('validTo'),
                                error: (canEdit && endsBeforeStart('validFrom'))
                                    || (showErrors && isReq('validTo') && isDateInvalid(formData.validTo))
                                    || undefined,
                                helperText: canEdit && endsBeforeStart('validFrom') ? "Can't be before Valid from" : undefined,
                            },
                        }}
                    />
                )}
            </>
        )
    }

    const renderAgentAndMachinery = () => {
        return (
            <>
                {'responsibleAgent' in formData && (
                    <TextField
                        slotProps={{ input: { readOnly: !canEdit } }}
                        fullWidth margin="normal" label="Done by"
                        name="responsibleAgent"
                        required={isReq('responsibleAgent')}
                        value={formData.responsibleAgent ?? ''}
                        onChange={handleChange}
                        error={showErrors && (isReq('responsibleAgent') && !(formData.responsibleAgent ? formData.responsibleAgent as string : '').trim())} />
                )}
                {'usesAgriculturalMachinery' in formData && (
                    <GenericSelect<AgriculturalMachine>
                        canEdit={canEdit && !!selectedParcel}
                        multiple={true}
                        endpoint=''
                        data={parcelMachines}
                        label={selectedParcel ? 'Machinery used' : 'Machinery used (choose a parcel first)'}
                        getOptionLabel={item => `${item.name} (${item.model})`}
                        getOptionValue={item => item["@id"].split(':')[3]}
                        setSelectedValue={setSelectedAgriMachines}
                        selectedValue={selectedAgriMachines}
                    />
                )}
            </>
        )
    }

    const renderSensorResultAndObservedProperty = () => {
        type SensorShape = { name: string };
        type ResultShape = { unit: string; hasValue: string };

        return (
            <>
                {'madeBySensor' in formData && (
                    <TextField
                        slotProps={{ input: { readOnly: !canEdit } }}
                        fullWidth margin="normal" label="Measured by"
                        name="madeBySensor.name"
                        required={isReq('madeBySensor.name')}
                        value={(formData.madeBySensor as SensorShape).name ?? ''}
                        onChange={handleChange}
                        error={fieldError('madeBySensor.name')}
                        helperText={fieldMessage('madeBySensor.name')} />
                )}
                {'hasResult' in formData && (
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                        <TextField
                            slotProps={{ input: { readOnly: !canEdit } }}
                            fullWidth margin="normal" label="Result"
                            name="hasResult.hasValue"
                            required={isReq('hasResult.hasValue')}
                            value={(formData.hasResult as ResultShape).hasValue ?? ''}
                            onChange={handleChange}
                            error={fieldError('hasResult.hasValue')}
                            helperText={fieldMessage('hasResult.hasValue')} />
                        <UnitField
                            margin="none"
                            readOnly={!canEdit}
                            name="hasResult.unit"
                            required={isReq('hasResult.unit')}
                            value={(formData.hasResult as ResultShape).unit ?? ''}
                            onChange={handleChange}
                            error={fieldError('hasResult.unit')}
                            helperText={fieldMessage('hasResult.unit')} />
                    </Stack>
                )}
                {'observedProperty' in formData && (
                    <TextField
                        slotProps={{ input: { readOnly: !canEdit } }}
                        fullWidth margin="normal" label="What was observed"
                        name="observedProperty"
                        required={isReq('observedProperty')}
                        value={formData.observedProperty ?? ''}
                        onChange={handleChange}
                        error={fieldError('observedProperty')}
                        helperText={fieldMessage('observedProperty')} />
                )}
            </>
        )
    }

    const renderSeverity = () => {
        return (
            <>
                {'severity' in formData && (
                    <GenericSelect<GenericAlertOptions['actions']['POST']['severity']['choices'][number], GenericAlertOptions>
                        canEdit={canEdit}
                        endpoint='proxy/farmcalendar/api/v1/Alerts/?format=json'
                        method="OPTIONS"
                        label='Severity'
                        selectedValue={severity}
                        setSelectedValue={setSeverity}
                        transformResponse={a => a.actions.POST.severity.choices}
                        getOptionLabel={item => item.display_name}
                        getOptionValue={item => item.value}
                        required={isReq('severity')}
                        error={showErrors && (isReq('severity') && !severity)}
                    />
                )}
            </>
        )
    }

    const renderUsesIrrigationSystem = () => {
        return (
            <>
                {'usesIrrigationSystem' in formData && (
                    <GenericSelect<IrrigationOperationOptions['actions']['POST']['usesIrrigationSystem']['choices'][number], IrrigationOperationOptions>
                        canEdit={canEdit}
                        endpoint='proxy/farmcalendar/api/v1/IrrigationOperations/?format=json'
                        method="OPTIONS"
                        label='Irrigation system'
                        selectedValue={usesIrrigationSystem}
                        setSelectedValue={setUsesIrrigationSystem}
                        transformResponse={a => a.actions.POST.usesIrrigationSystem.choices}
                        getOptionLabel={item => item.display_name}
                        getOptionValue={item => item.value}
                        required={isReq('usesIrrigationSystem')}
                        error={showErrors && (isReq('usesIrrigationSystem') && !usesIrrigationSystem)}
                    />
                )}
            </>
        )
    }

    const renderSelectedCrop = () => {
        // NTH: filter if parcel is selected
        return (
            <>
                {'hasAgriCrop' in formData && (
                    <GenericSelect<FarmCropModel>
                        canEdit={canEdit}
                        endpoint='proxy/farmcalendar/api/v1/FarmCrops/?format=json'
                        label='Crop'
                        selectedValue={selectedAgriCrop}
                        setSelectedValue={setSelectedAgriCrop}
                        getOptionLabel={item => [capitalise(item.name), capitalise(item.cropSpecies?.name), item.growth_stage].filter(Boolean).join(' · ')}
                        getOptionValue={item => item["@id"].split(':')[3]}
                        required={isReq('hasAgriCrop')}
                        error={showErrors && (isReq('hasAgriCrop') && !selectedAgriCrop)}
                    />
                )}
            </>
        )
    }

    const renderSelectedAnimal = () => {
        return (
            <>
                {'hasAnimal' in formData && (
                    <GenericSelect<FarmAnimalModel>
                        canEdit={canEdit && !!selectedParcel}
                        endpoint=''
                        data={parcelAnimals}
                        label={selectedParcel ? 'Animal' : 'Animal (choose a parcel first)'}
                        selectedValue={selectedAnimal}
                        setSelectedValue={setSelectedAnimal}
                        getOptionLabel={item => `${item.name || item.nationalID} - ${item.species} ${item.breed ? '(' + item.breed + ')' : ''}`}
                        getOptionValue={item => item["@id"].split(':')[3]}
                        required={isReq('hasAnimal')}
                        error={showErrors && (isReq('hasAnimal') && !selectedAnimal)}
                    />
                )}
            </>
        )
    }

    const renderLactationFields = () => {
        if (!('hasDaysInMilk' in formData)) return null;
        return (
            <>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField
                        slotProps={{ input: { readOnly: !canEdit } }}
                        fullWidth margin="normal" label="Days in milk"
                        name="hasDaysInMilk"
                        type="number"
                        required={isReq('hasDaysInMilk')}
                        value={shownNumber(valueAt(formData, 'hasDaysInMilk'))}
                        onChange={handleChange}
                        error={fieldError('hasDaysInMilk')}
                        helperText={fieldMessage('hasDaysInMilk')}
                    />
                    <TextField
                        slotProps={{ input: { readOnly: !canEdit } }}
                        fullWidth margin="normal" label="Lactation number"
                        name="hasLactationNumber"
                        type="number"
                        required={isReq('hasLactationNumber')}
                        value={shownNumber(valueAt(formData, 'hasLactationNumber'))}
                        onChange={handleChange}
                        error={fieldError('hasLactationNumber')}
                        helperText={fieldMessage('hasLactationNumber')}
                    />
                    <TextField
                        slotProps={{ input: { readOnly: !canEdit } }}
                        fullWidth margin="normal" label="Control"
                        name="hasControl"
                        required={isReq('hasControl')}
                        value={asText(valueAt(formData, 'hasControl'))}
                        onChange={handleChange}
                        error={fieldError('hasControl')}
                        helperText={fieldMessage('hasControl')}
                    />
                </Stack>
                {MEASUREMENTS.map(m => (
                    <Stack key={m.key} direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                        <TextField
                            slotProps={{ input: { readOnly: !canEdit } }}
                            fullWidth margin="normal" label={`${m.label} value`}
                            name={`${m.key}.hasValue`}
                            type="number"
                            required={isReq(`${m.key}.hasValue`)}
                            value={shownNumber(valueAt(formData, `${m.key}.hasValue`))}
                            onChange={handleChange}
                            error={fieldError(`${m.key}.hasValue`)}
                            helperText={fieldMessage(`${m.key}.hasValue`)}
                        />
                        <TextField
                            slotProps={{ input: { readOnly: !canEdit } }}
                            fullWidth margin="normal" label={`${m.label} unit`}
                            name={`${m.key}.unit`}
                            required={isReq(`${m.key}.unit`)}
                            value={asText(valueAt(formData, `${m.key}.unit`))}
                            onChange={handleChange}
                            error={fieldError(`${m.key}.unit`)}
                            helperText={fieldMessage(`${m.key}.unit`)}
                        />
                    </Stack>
                ))}
            </>
        )
    }

    const renderHasArea = () => {
        return (
            <>
                {'hasArea' in formData && (
                    <TextField
                        slotProps={{ input: { readOnly: !canEdit } }}
                        fullWidth
                        label="Area"
                        name="hasArea"
                        type="number"
                        required={isReq('hasArea')}
                        value={isNaN(formData.hasArea as number) ? '' : formData.hasArea}
                        onChange={handleChange}
                        error={showErrors && (isReq('hasArea') && isNaN(formData.hasArea as number))} />
                )}
            </>
        )
    }

    const renderOperatedOnCompostPile = () => {
        return (
            <>
                {'isOperatedOn' in formData && (
                    <TextField
                        slotProps={{ input: { readOnly: !canEdit } }}
                        fullWidth margin="normal" label="Compost pile"
                        name="isOperatedOn.@id"
                        required={isReq('isOperatedOn')}
                        value={operatedOnCompostPile}
                        onChange={handleOperatedOnCompostPile}
                        error={showErrors && ((isReq('isOperatedOn') && !operatedOnCompostPile.trim()) || Boolean(pileProblem(operatedOnCompostPile)))}
                        helperText={showErrors ? pileProblem(operatedOnCompostPile) : undefined} />
                )}
            </>
        )
    }

    const renderApplicationMethod = () => {
        return (
            <>
                {'hasApplicationMethod' in formData && (
                    <TextField
                        slotProps={{ input: { readOnly: !canEdit } }}
                        fullWidth margin="normal" label="Application method"
                        name="hasApplicationMethod"
                        required={isReq('hasApplicationMethod')}
                        value={formData.hasApplicationMethod}
                        onChange={handleChange}
                        error={fieldError('hasApplicationMethod')}
                        helperText={fieldMessage('hasApplicationMethod')} />
                )}
            </>
        )
    }

    const renderAppliedAmount = () => {
        type AppliedAmountShape = { unit: string, numericValue: number };

        return (
            <>
                {'hasAppliedAmount' in formData && (
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                        <TextField
                            slotProps={{ input: { readOnly: !canEdit } }}
                            fullWidth label={formData['@type'] === 'CropPlantingActivity' ? 'Amount planted' : 'Amount'}
                            name="hasAppliedAmount.numericValue"
                            type="number"
                            required={isReq('hasAppliedAmount.numericValue')}
                            value={isNaN((formData.hasAppliedAmount as AppliedAmountShape)['numericValue']) ?
                                '' : (formData.hasAppliedAmount as AppliedAmountShape)["numericValue"]}
                            onChange={handleChange}
                            error={fieldError('hasAppliedAmount.numericValue')}
                            helperText={fieldMessage('hasAppliedAmount.numericValue')} />
                        {formData['@type'] === 'IrrigationOperation' ? (
                            // FE-only convention: irrigation applied-amount unit is restricted to
                            // a fixed set (not enforced by BE). Labels use superscript m³.
                            <TextField
                                select
                                slotProps={{ input: { readOnly: !canEdit } }}
                                fullWidth margin="normal" label="Unit"
                                name="hasAppliedAmount.unit"
                                required={isReq('hasAppliedAmount.unit')}
                                value={(formData.hasAppliedAmount as AppliedAmountShape).unit ?? ''}
                                onChange={handleChange}
                                error={fieldError('hasAppliedAmount.unit')}
                                helperText={fieldMessage('hasAppliedAmount.unit')}>
                                <MenuItem value="m3">m³</MenuItem>
                                <MenuItem value="m3/hectare">m³/hectare</MenuItem>
                            </TextField>
                        ) : (
                            <UnitField
                            margin="none"
                                readOnly={!canEdit}
                                name="hasAppliedAmount.unit"
                                required={isReq('hasAppliedAmount.unit')}
                                value={(formData.hasAppliedAmount as AppliedAmountShape).unit ?? ''}
                                onChange={handleChange}
                                error={fieldError('hasAppliedAmount.unit')}
                                helperText={fieldMessage('hasAppliedAmount.unit')} />
                        )}
                    </Stack>
                )}
            </>
        )
    }

    /** A field of the activity by name, for the fields only some activity types have. */
    const fieldValue = (name: string): unknown => (formData as unknown as Record<string, unknown>)[name];
    type QuantityShape = { unit?: string | null, hasValue?: string | number | null };
    const productionAmount = () => (fieldValue('productionAmount') ?? {}) as QuantityShape;

    const renderPlantingFrom = () => {
        if (!('plantingFrom' in formData)) return null;
        return (
            <TextField
                slotProps={{ input: { readOnly: !canEdit } }}
                fullWidth label="Planted from"
                name="plantingFrom"
                value={(fieldValue('plantingFrom') as string | null) ?? ''}
                onChange={handleChange}
                helperText="For example seed, seedlings, cuttings or tubers" />
        );
    }

    const renderProductionAmount = () => {
        if (!('productionAmount' in formData)) return null;
        const amount = productionAmount();
        return (
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                    slotProps={{ input: { readOnly: !canEdit } }}
                    fullWidth label="Amount harvested"
                    name="productionAmount.hasValue"
                    type="number"
                    required={isReq('productionAmount.hasValue')}
                    value={shownNumber(amount.hasValue)}
                    onChange={handleChange}
                    error={fieldError('productionAmount.hasValue')}
                    helperText={fieldMessage('productionAmount.hasValue')} />
                <UnitField
                    margin="none"
                    readOnly={!canEdit}
                    name="productionAmount.unit"
                    required={isReq('productionAmount.unit')}
                    value={amount.unit ?? ''}
                    onChange={handleChange}
                    error={fieldError('productionAmount.unit')}
                    helperText={fieldMessage('productionAmount.unit')} />
            </Stack>
        );
    }

    const renderCultivationSeason = () => {
        if (!('cultivationSeason' in formData)) return null;
        return (
            <TextField
                slotProps={{ input: { readOnly: !canEdit } }}
                fullWidth label="Season"
                name="cultivationSeason"
                value={(fieldValue('cultivationSeason') as string | null) ?? ''}
                onChange={handleChange}
                helperText="For example 2026, or 2026/2027 for a crop that grows over winter" />
        );
    }

    const renderPesticide = () => {
        return (
            <>
                {'usesPesticide' in formData && (
                    <SearchableSelect<PesticideModel>
                        canEdit={canEdit}
                        endpoint='proxy/farmcalendar/api/v1/Pesticides/?format=json'
                        itemEndpoint={(id) => `proxy/farmcalendar/api/v1/Pesticides/${id}/?format=json`}
                        label='Pesticide'
                        selectedValue={selectedPesticide}
                        setSelectedValue={setSelectedPesticide}
                        getOptionLabel={item => `${item.hasCommercialName} - ${item.hasActiveSubstance} - ${item.hasPreharvestInterval}`}
                        getOptionValue={item => item["@id"].split(':')[3]}
                        required={isReq('usesPesticide')}
                        error={showErrors && (isReq('usesPesticide') && !selectedPesticide)}
                    />
                )}
            </>
        )
    }

    const renderFertilizer = () => {
        return (
            <>
                {'usesFertilizer' in formData && (
                    <SearchableSelect<FertilizerModel>
                        canEdit={canEdit}
                        endpoint='proxy/farmcalendar/api/v1/Fertilizers/?format=json'
                        itemEndpoint={(id) => `proxy/farmcalendar/api/v1/Fertilizers/${id}/?format=json`}
                        label='Fertiliser'
                        selectedValue={selectedFertilizer}
                        setSelectedValue={setSelectedFertilizer}
                        getOptionLabel={item => `${item.hasCommercialName} - ${item.hasActiveSubstance} - ${item.hasNutrientConcentration}`}
                        getOptionValue={item => item["@id"].split(':')[3]}
                        required={isReq('usesFertilizer')}
                        error={showErrors && (isReq('usesFertilizer') && !selectedFertilizer)}
                    />
                )}
            </>
        )
    }

    const renderCompostMaterials = () => {
        return (
            <>
                {'hasCompostMaterial' in formData && (
                    <Box display={'flex'} flexDirection={'column'} gap={2}>
                        <Typography variant="h6">Compost materials</Typography>
                        {(formData.hasCompostMaterial as AddRawMaterialOperationModel['hasCompostMaterial']).map((compMat) => {
                            const problems = showErrors ? materialProblems(compMat) : undefined;
                            return (
                                <Card key={`compMat-${compMat["@id"]}`} /*sx={{ backgroundColor: theme.palette.background.default }}*/>
                                    <CardContent>
                                        <Stack display={'flex'} direction={{ sm: 'column', md: 'row' }} gap={2}>
                                            <Box display={'flex'} gap={2} minWidth={"60%"}>
                                                <TextField fullWidth label="Material name"
                                                    slotProps={{ input: { readOnly: !canEdit } }}
                                                    name="typeName"
                                                    value={compMat.typeName ?? ''}
                                                    onChange={handleCompostMaterialChange(compMat["@id"])}
                                                    error={showErrors && (!compMat.typeName?.trim() || Boolean(problems?.typeName))}
                                                    helperText={problems?.typeName} />
                                                <TextField fullWidth label="Quantity"
                                                    slotProps={{ input: { readOnly: !canEdit } }}
                                                    name="quantityValue.numericValue"
                                                    type="number"
                                                    value={isNaN(compMat.quantityValue.numericValue) ? '' : compMat.quantityValue.numericValue}
                                                    onChange={handleCompostMaterialChange(compMat["@id"])}
                                                    error={showErrors && (!asText(compMat.quantityValue.numericValue).trim() || Boolean(problems?.numericValue))}
                                                    helperText={problems?.numericValue} />
                                            </Box>
                                            <Box display={'flex'} gap={2} flex={1} minWidth={200}>
                                                <TextField fullWidth label="Unit"
                                                    slotProps={{ input: { readOnly: !canEdit } }}
                                                    name="quantityValue.unit"
                                                    value={compMat.quantityValue.unit ?? ''}
                                                    onChange={handleCompostMaterialChange(compMat["@id"])}
                                                    error={showErrors && (!compMat.quantityValue.unit?.trim() || Boolean(problems?.unit))}
                                                    helperText={problems?.unit} />
                                                <IconButton aria-label="remove"
                                                    disabled={!canEdit}
                                                    onClick={handleRemoveCompostMaterial(compMat["@id"])}>
                                                    <RemoveCircleOutlineIcon />
                                                </IconButton>
                                            </Box>
                                        </Stack>
                                    </CardContent>
                                </Card>
                            );
                        })}
                        {canEdit &&
                            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
                                <Button variant="outlined"
                                    startIcon={<AddIcon />}
                                    onClick={handleAddCompostMaterial}
                                >
                                    Add compost material
                                </Button>
                            </Box>
                        }
                    </Box>
                )}
            </>
        )
    }

    const renderNestedActivities = () => {
        let nestedActivities = [];
        if ('hasMeasurement' in formData) {
            nestedActivities.push(...(formData.hasMeasurement as any));
        }
        if ('hasNestedOperation' in formData) {
            nestedActivities.push(...(formData.hasNestedOperation as any));
        }
        if (nestedActivities.length && allActivities.length) {
            const allActivitiesWithEndpoints = allActivities.map(a => {
                return {
                    ...a,
                    activity_endpoint: activityTypes.find(at => at["@id"].split(':')[3] === a.activityType["@id"].split(':')[3])?.activity_endpoint
                }
            })

            nestedActivities = nestedActivities.map(na => {
                const naID = na["@id"].split(':')[3];
                const additionalParams = allActivitiesWithEndpoints.find(a => a["@id"].split(':')[3] === naID);

                return {
                    ...na,
                    title: additionalParams?.title,
                    hasStartDatetime: additionalParams?.hasStartDatetime,
                    hasEndDatetime: additionalParams?.hasEndDatetime,
                    activity_endpoint: additionalParams?.activity_endpoint
                }
            })
        }
        return (
            <>
                {nestedActivities.length > 0 &&
                    <Card>
                        <CardContent>
                            <Typography variant="h6">Nested activities</Typography>
                            <List dense={nestedActivities.length > 10}>
                                {nestedActivities.map((n: any) => {
                                    return <ListItem key={`nested-activity-${n["@id"]}`} disablePadding>
                                        <ListItemButton onClick={() => {
                                            navigate(`/farm-calendar/edit-activity/${n["@id"].split(":")[3]}`, { state: { api: n.activity_endpoint, activityTypes: activityTypes } })

                                        }}>
                                            <ListItemText
                                                primary={`${n.title} (${dayjs(n.hasStartDatetime).format('YYYY-MM-DD HH:mm')} - ${dayjs(n.hasEndDatetime).format('YYYY-MM-DD HH:mm')})`}
                                            />
                                        </ListItemButton>
                                    </ListItem>
                                })}
                            </List>
                        </CardContent>
                    </Card>
                }
            </>
        )
    }
    /** Field rendering helpers end */

    /** -------------------------------------------------------------------------- */

    /** Validation start */
    const fieldValidators: Record<string, () => boolean> = {
        'title': () => !!formData.title?.trim(),
        'responsibleAgent': () => !!((formData as any).responsibleAgent ?? '').toString().trim(),
        'hasStartDatetime': () => !isDateInvalid((formData as any).hasStartDatetime),
        'phenomenonTime': () => !isDateInvalid((formData as any).phenomenonTime),
        'validFrom': () => !isDateInvalid((formData as any).validFrom),
        'validTo': () => !isDateInvalid((formData as any).validTo),
        'operatedOn': () => !!selectedParcel,
        'hasAgriCrop': () => !!selectedAgriCrop,
        'usesPesticide': () => !!selectedPesticide,
        'usesFertilizer': () => !!selectedFertilizer,
        'usesIrrigationSystem': () => !!usesIrrigationSystem,
        'relatedObservation': () => !!parentActivity,
        'isOperatedOn': () => !!operatedOnCompostPile.trim(),
        'hasArea': () => !isNaN((formData as any).hasArea as number),
        'hasAppliedAmount.numericValue': () => !isNaN(((formData as any).hasAppliedAmount?.numericValue) as number),
        'hasAppliedAmount.unit': () => !!((formData as any).hasAppliedAmount?.unit ?? '').toString().trim(),
        'productionAmount.hasValue': () => filled('productionAmount.hasValue'),
        'productionAmount.unit': () => filled('productionAmount.unit'),
        'hasResult.hasValue': () => !!((formData as any).hasResult?.hasValue ?? '').toString().trim(),
        'hasResult.unit': () => !!((formData as any).hasResult?.unit ?? '').toString().trim(),
        'observedProperty': () => !!((formData as any).observedProperty ?? '').toString().trim(),
        'madeBySensor.name': () => !!((formData as any).madeBySensor?.name ?? '').toString().trim(),
        'hasApplicationMethod': () => !!((formData as any).hasApplicationMethod ?? '').toString().trim(),
        'severity': () => !!severity,
        'hasAnimal': () => !!selectedAnimal,
        // Measurement values come from Farm Calendar as numbers, which are NaN once emptied: filled() counts that as empty.
        ...Object.fromEntries(['hasDaysInMilk', 'hasLactationNumber', 'hasControl', ...MEASUREMENTS.flatMap(m => [`${m.key}.hasValue`, `${m.key}.unit`])]
            .map(name => [name, () => filled(name)])),
        'hasCompostMaterial': () => {
            const arr = (formData as any).hasCompostMaterial;
            if (!Array.isArray(arr) || arr.length === 0) return false;
            return arr.every((m: any) =>
                !!m.typeName?.trim()
                && !!asText(m.quantityValue?.numericValue).trim()
                && !!m.quantityValue?.unit?.trim()
            );
        },
    };

    const isFormInvalid = !selectedParcel || Array.from(requiredKeys).some(k => {
        const fn = fieldValidators[k];
        return fn ? !fn() : false;
    });
    /** Validation end */

    /** Button handler functions start */
    const prepPostAndPatch = () => {
        let body = { ...formData };
        if ('hasAgriParcel' in body) {
            (body.hasAgriParcel as { '@id': string })['@id'] = `urn:farmcalendar:Parcel:${selectedParcel}`;
        } else if ('operatedOn' in body) {
            (body.operatedOn as { '@id': string })['@id'] = `urn:farmcalendar:Parcel:${selectedParcel}`;
        }
        if ('isPartOfActivity' in body) {
            if (!body.isPartOfActivity) {
                body.isPartOfActivity = { '@id': '', '@type': 'FarmCalendarActivity' }
            }
            if (parentActivity) {
                (body.isPartOfActivity as { '@id': string })['@id'] = `urn:farmcalendar:FarmCalendarActivity:${parentActivity}`;
            } else {
                body.isPartOfActivity = null;
            }
        } else if ('relatedObservation' in body) {
            if (!body.relatedObservation) {
                body.relatedObservation = { '@id': '', '@type': 'Observation' }
            }
            if (parentActivity) {
                (body.relatedObservation as { '@id': string })['@id'] = `urn:farmcalendar:Observation:${parentActivity}`;
            } else {
                body.relatedObservation = null;
            }
        }
        if ('hasAgriCrop' in body) {
            (body.hasAgriCrop as { '@id': string })['@id'] = `urn:farmcalendar:FarmCrop:${selectedAgriCrop}`;
        }
        if ('hasAnimal' in body) {
            (body.hasAnimal as { '@id': string })['@id'] = `urn:farmcalendar:Animal:${selectedAnimal}`;
        }
        if ('usesAgriculturalMachinery' in body) {
            (body.usesAgriculturalMachinery as string[]) = selectedAgriMachines;
        }
        if ('isOperatedOn' in body) {
            (body.isOperatedOn as { '@id': string })['@id'] = `urn:farmcalendar:CompostPile:${operatedOnCompostPile}`;
        }
        if ('usesPesticide' in body) {
            (body.usesPesticide as { '@id': string })['@id'] = `urn:farmcalendar:Pesticide:${selectedPesticide}`;
        }
        if ('usesFertilizer' in body) {
            if (!body.usesFertilizer) {
                body.usesFertilizer = { '@id': '', '@type': 'Fertilizer' };
            }
            (body.usesFertilizer as { '@id': string })['@id'] = `urn:farmcalendar:Fertilizer:${selectedFertilizer}`;
        }
        if ('severity' in body) {
            body.severity = severity;
        }
        // Necessary for generic alerts as they have this field set to null
        if ('quantityValue' in body && !body.quantityValue) {
            body.quantityValue = {};
        }
        if ('usesIrrigationSystem' in body) {
            body.usesIrrigationSystem = usesIrrigationSystem;
        }
        if ('hasArea' in body && (body.hasArea === '' || Number.isNaN(body.hasArea))) {
            (body as Record<string, unknown>).hasArea = null;
        }
        return body;
    }

    /** Shows what is missing instead of a disabled button with no explanation. */
    const readyToSave = () => {
        if (!isFormInvalid && !hasWrongValues && !datesOutOfOrder) return true;
        setShowErrors(true);
        notify('error', hasWrongValues
            ? 'Check the highlighted fields.'
            : isFormInvalid
                ? 'Some required fields are empty. Fill in the fields marked in red.'
                : 'The end is before the start. Change the date marked in red.');
        setTimeout(() => document.querySelector('.Mui-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
        return false;
    };

    const handlePost = () => {
        if (!readyToSave()) return;
        onAdd && onAdd(prepPostAndPatch());
    };

    const handlePatch = () => {
        if (!readyToSave()) return;
        onSave && onSave(prepPostAndPatch());
    }

    const handleDelete = () => {
        onDelete && onDelete();
    };
    /** Button handler functions end */

    return (
        <>
            <Card>
                <CardContent>
                    <Stack direction={'column'} spacing={2}>
                        <TextField
                            slotProps={{ input: { readOnly: !canEdit } }}
                            fullWidth margin="normal" label="Title" name="title"
                            required={isReq('title')}
                            value={formData.title ?? ''} onChange={handleChange}
                            error={fieldError('title')}
                            helperText={fieldMessage('title')}
                        />
                        {renderDateFields()}
                        <TextField
                            slotProps={{ input: { readOnly: !canEdit } }}
                            fullWidth margin="normal" multiline rows={4} label="Details" name="details"
                            value={formData.details ?? ''} onChange={handleChange}
                        />
                        {renderAgentAndMachinery()}
                        <GenericSelect<FarmParcelModel>
                            canEdit={canEdit}
                            endpoint='proxy/farmcalendar/api/v1/FarmParcels/?format=json'
                            label='Parcel'
                            selectedValue={selectedParcel}
                            setSelectedValue={setSelectedParcel}
                            getOptionLabel={item => `${item.identifier} (${item.category})`}
                            getOptionValue={item => item["@id"].split(':')[3]}
                            required
                            error={showErrors && (!selectedParcel)}
                        />
                        {/* NTH: string filtering of the displayed activities */}
                        <GenericSelect<FarmCalendarActivityModel>
                            canEdit={canEdit}
                            endpoint=''
                            data={'relatedObservation' in formData ? allObservations : allActivities}
                            label={'relatedObservation' in formData ? 'Related observation' : 'Part of another activity (optional)'}
                            // Filtering out the current activity to avoid recursive links
                            transformResponse={resp => {
                                return resp.filter(fa => {
                                    return fa["@id"].split(':')[3] !== formData["@id"].split(':')[3]
                                })
                            }}
                            selectedValue={parentActivity}
                            setSelectedValue={setParentActivity}
                            getOptionLabel={item => {
                                const start = (item as any).hasStartDatetime ?? (item as any).phenomenonTime;
                                const end = (item as any).hasEndDatetime;
                                return `${item.title} (${dayjs(start).format('YYYY-MM-DD HH:mm')}${end ? ` - ${dayjs(end).format('YYYY-MM-DD HH:mm')}` : ''})`;
                            }}
                            getOptionValue={item => item["@id"].split(':')[3]}
                            required={isReq('relatedObservation')}
                            error={showErrors && (isReq('relatedObservation') && !parentActivity)}
                        />
                        {renderSeverity()}
                        {renderSensorResultAndObservedProperty()}
                        {renderSelectedCrop()}
                        {renderPlantingFrom()}
                        {renderCultivationSeason()}
                        {renderSelectedAnimal()}
                        {renderLactationFields()}
                        {renderHasArea()}
                        {renderOperatedOnCompostPile()}
                        {renderAppliedAmount()}
                        {renderProductionAmount()}
                        {renderUsesIrrigationSystem()}
                        {renderApplicationMethod()}
                        {renderPesticide()}
                        {renderFertilizer()}
                        {renderCompostMaterials()}
                        {renderNestedActivities()}
                    </Stack>
                </CardContent>
            </Card>
            <Box sx={{ display: 'flex', justifyContent: 'flex-start', gap: 2 }}>
                {onAdd && <Button
                    variant="contained"
                    color="primary"
                    startIcon={<AddIcon />}
                    loading={loading}
                    loadingPosition="start"
                    disabled={!canEdit}
                    onClick={handlePost}
                >
                    Save activity
                </Button>}
                {onSave && <Button
                    variant="contained"
                    color="primary"
                    startIcon={<SaveIcon />}
                    loading={loading}
                    loadingPosition="start"
                    disabled={!canEdit}
                    onClick={handlePatch}
                >
                    Save changes
                </Button>}
            </Box>
            {onDelete && (
                <DeleteSection
                    thing="activity"
                    name={formData.title || undefined}
                    onConfirm={handleDelete}
                    canDelete={canDelete && !loading}
                    busy={loading}
                />
            )}
        </>
    )
}

export default ActivityDynamicCRUDActions;