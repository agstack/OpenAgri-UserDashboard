import { FertilizerModel } from "@models/Fertilizer";
import CatalogueListPage from "@pages/dashboard/services/FarmCalendar/Catalogue/CatalogueListPage";
import AddFertilizer from "./AddFertilizer/AddFertilizer";

const FertilizersPage = () => (
    <CatalogueListPage<FertilizerModel>
        endpoint="proxy/farmcalendar/api/v1/Fertilizers/"
        detailPath="/fertilizers"
        singular="fertiliser"
        plural="fertilisers"
        extraColumn={{ label: 'Nutrient conc.', numeric: false, value: (f) => f.hasNutrientConcentration }}
        AddForm={AddFertilizer}
    />
);

export default FertilizersPage;
