import { useCallback } from 'react';
import dayjs from 'dayjs';
import FarmAssetListPage from '@pages/dashboard/services/FarmCalendar/FarmAssets/FarmAssetListPage';
import { AgriculturalMachine } from '@models/AgriculturalMachine';
import AddAgriculturalMachine from './AddAgriculturalMachine/AddAgriculturalMachine';
import useApiFields from '@hooks/useApiFields';
import { machineTypeLabel } from '@utils/machineTypes';

const AgriculturalMachinesPage = () => {
    // The Type column and filter appear once the Farm Calendar in use has machine types.
    const typeChoices = useApiFields('AgriculturalMachines')?.machine_type?.choices;
    const hasTypes = Boolean(typeChoices?.length);

    // Stable until the type choices arrive, so the list isn't rebuilt on every render.
    const toRow = useCallback(
        (m: AgriculturalMachine) => {
            const farmCalendarLabel = typeChoices?.find((c) => String(c.value) === m.machine_type)?.display_name;
            return {
                name: m.name,
                type: hasTypes && m.machine_type ? machineTypeLabel(m.machine_type, farmCalendarLabel) : '',
                make: [m.manufacturer, m.model].filter(Boolean).join(' · '),
                serial: m.seria_number ?? '',
                purchased:
                    m.purchase_date && dayjs(m.purchase_date).isValid()
                        ? dayjs(m.purchase_date).format('D MMM YYYY')
                        : '',
            };
        },
        [typeChoices, hasTypes],
    );

    return (
        <FarmAssetListPage<AgriculturalMachine>
            endpoint="AgriculturalMachines"
            singular="machine"
            plural="machines"
            detailPath="../agricultural-machines"
            AddForm={AddAgriculturalMachine}
            searchPlaceholder={
                hasTypes
                    ? 'Search by name, type, make, model or serial number'
                    : 'Search by name, make, model or serial number'
            }
            toRow={toRow}
            columns={[
                { id: 'name', numeric: false, label: 'Name' },
                ...(hasTypes ? [{ id: 'type', numeric: false, label: 'Type' }] : []),
                { id: 'make', numeric: false, label: 'Make and model' },
                { id: 'serial', numeric: false, label: 'Serial number', hideOnPhone: true },
                { id: 'purchased', numeric: false, label: 'Bought', disableSort: true },
            ]}
            filterBy={hasTypes ? { column: 'type', label: 'Type', allLabel: 'All types' } : undefined}
        />
    );
};

export default AgriculturalMachinesPage;
