import { PesticideModel } from "@models/Pesticide";
import CatalogueListPage from "@pages/dashboard/services/FarmCalendar/Catalogue/CatalogueListPage";
import AddPesticide from "./AddPesticide/AddPesticide";

const PesticidesPage = () => (
    <CatalogueListPage<PesticideModel>
        endpoint="proxy/farmcalendar/api/v1/Pesticides/"
        detailPath="/pesticides"
        singular="pesticide"
        plural="pesticides"
        extraColumn={{ label: 'Preharvest (days)', numeric: true, value: (p) => p.hasPreharvestInterval }}
        AddForm={AddPesticide}
    />
);

export default PesticidesPage;
