import { createContext, useContext } from 'react';

interface GuidedTourContextValue {
    startTour: () => void;
}

const GuidedTourContext = createContext<GuidedTourContextValue>({ startTour: () => { } });

export default GuidedTourContext;

/** Starts the tour again, e.g. from the account menu. */
export const useGuidedTour = () => useContext(GuidedTourContext);
