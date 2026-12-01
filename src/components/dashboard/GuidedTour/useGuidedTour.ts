import { createContext, useContext } from 'react';

interface GuidedTourContextValue {
    startTour: () => void;
}

export const GuidedTourContext = createContext<GuidedTourContextValue>({ startTour: () => { } });

/** Starts the tour again, e.g. from the account menu. */
export const useGuidedTour = () => useContext(GuidedTourContext);
