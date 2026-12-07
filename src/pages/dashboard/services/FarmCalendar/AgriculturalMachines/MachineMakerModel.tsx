import { useEffect, useMemo } from 'react';
import { Stack } from '@mui/material';
import useFetch from '@hooks/useFetch';
import { AgriculturalMachine } from '@models/AgriculturalMachine';
import SuggestField, { Suggestion } from '@components/shared/SuggestField/SuggestField';
import { MACHINE_MAKERS } from '@data/machineMakers';

/** A drone model the Weather service's flight forecast knows. */
interface DroneModel {
    manufacturer: string;
    model: string;
}

const DRONE_TYPE = 'uav';
const norm = (text: string) => text.split(/\s+/).filter(Boolean).join(' ').toLowerCase();

interface MachineMakerModelProps {
    manufacturer: string;
    model: string;
    onChange: (field: 'manufacturer' | 'model', value: string) => void;
    machineType: string;
    /** Farm Calendar accepts a machine without manufacturer and model (a drone still needs its model). */
    optional: boolean;
    problemFor: (field: 'manufacturer' | 'model') => string | undefined;
    canEdit?: boolean;
}

/**
 * Manufacturer and model. Manufacturers: the farm's own first, then common makers for the
 * machine type. For a drone the model is offered from the flight forecast's drone list, so the
 * Weather service can match it; another model can still be typed, with a note that it won't
 * get flight forecasts.
 */
const MachineMakerModel = ({
    manufacturer,
    model,
    onChange,
    machineType,
    optional,
    problemFor,
    canEdit = true,
}: MachineMakerModelProps) => {
    const isDrone = machineType === DRONE_TYPE;

    const { fetchData: fetchMachines, response: machines } = useFetch<AgriculturalMachine[]>(
        'proxy/farmcalendar/api/v1/AgriculturalMachines/?format=json',
        { method: 'GET' },
    );
    const { fetchData: fetchDrones, response: drones } = useFetch<DroneModel[]>(
        'proxy/weather_data/api/data/uav-models/',
        { method: 'GET' },
    );
    useEffect(() => {
        if (canEdit) fetchMachines();
    }, [canEdit]); // eslint-disable-line react-hooks/exhaustive-deps
    // Asked only once a drone is chosen; a Weather service without this list leaves the field as free text.
    useEffect(() => {
        if (canEdit && isDrone && drones === undefined) fetchDrones();
    }, [canEdit, isDrone]); // eslint-disable-line react-hooks/exhaustive-deps
    const droneList = useMemo(() => (Array.isArray(drones) ? drones : []), [drones]);

    const makerSuggestions = useMemo<Suggestion[]>(() => {
        const own: string[] = [];
        for (const m of Array.isArray(machines) ? machines : []) {
            const name = m.manufacturer?.trim();
            if (name && !own.some((o) => norm(o) === norm(name))) own.push(name);
        }
        const ownKeys = new Set(own.map(norm));
        const common = (MACHINE_MAKERS[machineType] ?? []).filter((m) => !ownKeys.has(norm(m)));
        return [
            ...own
                .sort((a, b) => a.localeCompare(b))
                .map((m): Suggestion => ({ label: m, group: 'Used on this farm' })),
            ...common.map((m): Suggestion => ({ label: m, group: 'Common makers' })),
        ];
    }, [machines, machineType]);

    const modelSuggestions = useMemo<Suggestion[]>(
        () =>
            isDrone
                ? droneList.map((d): Suggestion => ({
                      label: d.model,
                      group: d.manufacturer,
                      keywords: [d.manufacturer],
                  }))
                : [],
        [isDrone, droneList],
    );

    const knownDrone = droneList.find((d) => norm(d.model) === norm(model));
    const modelHelper =
        problemFor('model') ??
        (isDrone && canEdit
            ? model.trim() && droneList.length && !knownDrone
                ? "Not in the flight forecast's drone list, so this drone won't get flight forecasts."
                : 'Choose it from the drone list so it gets flight forecasts.'
            : undefined);

    const setModel = (value: string) => {
        onChange('model', value);
        // Picking a listed drone fills in its maker when none is given yet.
        const listed = isDrone ? droneList.find((d) => norm(d.model) === norm(value)) : undefined;
        if (listed && !manufacturer.trim()) onChange('manufacturer', listed.manufacturer);
    };

    return (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <SuggestField
                canEdit={canEdit}
                label="Manufacturer"
                name="manufacturer"
                required={!optional}
                value={manufacturer}
                onChange={(v) => onChange('manufacturer', v)}
                suggestions={makerSuggestions}
                error={Boolean(problemFor('manufacturer'))}
                helperText={problemFor('manufacturer')}
            />
            <SuggestField
                canEdit={canEdit}
                label="Model"
                name="model"
                required={!optional || isDrone}
                value={model}
                onChange={setModel}
                suggestions={modelSuggestions}
                error={Boolean(problemFor('model'))}
                helperText={modelHelper}
            />
        </Stack>
    );
};

export default MachineMakerModel;
