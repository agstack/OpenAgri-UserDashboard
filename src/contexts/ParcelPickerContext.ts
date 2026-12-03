import { createContext, useContext } from 'react';

interface ParcelPickerContextValue {
    openPicker: () => void;
}

const ParcelPickerContext = createContext<ParcelPickerContextValue>({ openPicker: () => { } });

export default ParcelPickerContext;

/** Opens the one parcel picker, e.g. from a page that needs a parcel. */
export const useParcelPicker = () => useContext(ParcelPickerContext);
