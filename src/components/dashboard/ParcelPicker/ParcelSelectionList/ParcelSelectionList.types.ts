import { FarmParcelModel } from "@models/FarmParcel";

export interface ParcelSelectionListProps {
    parcels: FarmParcelModel[];
    selectedParcelId?: string;
    f: (parcel?: FarmParcelModel) => void;
    farmNamesById?: Record<string, string>;
    /** "Hooglede, West Flanders", by farm @id. */
    farmPlacesById?: Record<string, string>;
    /** Crop names by the parcel's id (the last part of its @id). */
    cropNamesByParcel?: Record<string, string[]>;
}
