import FarmAssetListPage from '@pages/dashboard/services/FarmCalendar/FarmAssets/FarmAssetListPage';
import { FarmAnimalModel } from '@models/FarmAnimalModel';
import AddFarmAnimal from './AddFarmAnimal/AddFarmAnimal';

const FarmAnimalsPage = () => (
    <FarmAssetListPage<FarmAnimalModel>
        endpoint="FarmAnimals"
        singular="animal"
        plural="animals"
        detailPath="../farm-animals"
        AddForm={AddFarmAnimal}
        searchPlaceholder="Search by name, ID, species, breed or group"
        toRow={(a) => ({
            name: a.name,
            nationalID: a.nationalID ?? '',
            species: [a.species, a.breed].filter(Boolean).join(' · '),
            group: a.isMemberOfAnimalGroup?.hasName ?? '',
        })}
        columns={[
            { id: 'name', numeric: false, label: 'Name' },
            { id: 'nationalID', numeric: false, label: 'National ID' },
            { id: 'species', numeric: false, label: 'Species and breed' },
            { id: 'group', numeric: false, label: 'Group' },
        ]}
    />
);

export default FarmAnimalsPage;
