import FarmAssetListPage from '@pages/dashboard/services/FarmCalendar/FarmAssets/FarmAssetListPage';
import { FarmCropModel } from '@models/FarmCrop';
import AddFarmCrop from './AddFarmCrop/AddFarmCrop';
import { capitalise } from '@utils/text';

const kcText = (c: FarmCropModel) =>
    [
        ['initial', c.kc_init],
        ['mid', c.kc_mid],
        ['late', c.kc_end],
    ]
        .filter(([, v]) => v != null && v !== '')
        .map(([stage, v]) => `${stage} ${Number(v)}`)
        .join(' · ');

const FarmCropsPage = () => (
    <FarmAssetListPage<FarmCropModel>
        endpoint="FarmCrops"
        singular="crop"
        plural="crops"
        detailPath="../farm-crops"
        AddForm={AddFarmCrop}
        searchPlaceholder="Search by crop, species, stage or parcel"
        toRow={(c) => ({
            // Shown with a capital ("potato" → "Potato"); the stored names are left as they are.
            name: capitalise(c.name),
            species: [capitalise(c.cropSpecies?.name), capitalise(c.cropSpecies?.variety)].filter(Boolean).join(' · '),
            growth_stage: c.growth_stage ?? '',
            kc: kcText(c),
        })}
        columns={[
            { id: 'name', numeric: false, label: 'Crop' },
            { id: 'species', numeric: false, label: 'Species and variety' },
            { id: 'growth_stage', numeric: false, label: 'Growth stage' },
            { id: 'kc', numeric: false, label: 'Crop coefficient (Kc)', disableSort: true, hideOnPhone: true },
        ]}
    />
);

export default FarmCropsPage;
