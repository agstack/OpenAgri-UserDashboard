import dayjs from "dayjs";
import FarmAssetListPage from "../FarmAssets/FarmAssetListPage";
import { AgriculturalMachine } from "@models/AgriculturalMachine";
import AddAgriculturalMachine from "./AddAgriculturalMachine/AddAgriculturalMachine";

const AgriculturalMachinesPage = () => (
    <FarmAssetListPage<AgriculturalMachine>
        endpoint="AgriculturalMachines"
        singular="machine"
        plural="machines"
        detailPath="../agricultural-machines"
        AddForm={AddAgriculturalMachine}
        searchPlaceholder="Search by name, make, model or serial number"
        toRow={(m) => ({
            name: m.name,
            make: [m.manufacturer, m.model].filter(Boolean).join(' · '),
            serial: m.seria_number ?? '',
            purchased: m.purchase_date && dayjs(m.purchase_date).isValid() ? dayjs(m.purchase_date).format('D MMM YYYY') : '',
        })}
        columns={[
            { id: 'name', numeric: false, label: 'Name' },
            { id: 'make', numeric: false, label: 'Make and model' },
            { id: 'serial', numeric: false, label: 'Serial number', hideOnPhone: true },
            { id: 'purchased', numeric: false, label: 'Bought', disableSort: true },
        ]}
    />
);

export default AgriculturalMachinesPage;
