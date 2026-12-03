import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Skeleton, Typography, useMediaQuery, useTheme } from "@mui/material";
import PlaceIcon from '@mui/icons-material/Place';
import useFetch from "@hooks/useFetch";
import { useSession } from "@contexts/SessionContext";
import { FarmParcelModel } from "@models/FarmParcel";
import { FarmModel } from "@models/Farm";
import LoadError from "@components/shared/LoadError/LoadError";
import ParcelSelectionList from "@components/dashboard/ParcelSelectionModule/ParcelSelectionList/ParcelSelectionList";

interface ParcelPickerContextValue {
    openPicker: () => void;
}

const ParcelPickerContext = createContext<ParcelPickerContextValue>({ openPicker: () => { } });

/** Opens the one parcel picker, e.g. from a page that needs a parcel. */
export const useParcelPicker = () => useContext(ParcelPickerContext);

/** Provides the parcel picker to the header and to every page. */
export const ParcelPickerProvider = ({ children }: { children: ReactNode }) => {
    const [open, setOpen] = useState(false);
    const value = useMemo(() => ({ openPicker: () => setOpen(true) }), []);
    return (
        <ParcelPickerContext.Provider value={value}>
            {children}
            <ParcelPickerDialog open={open} onClose={() => setOpen(false)} />
        </ParcelPickerContext.Provider>
    );
};

/** Header button showing the selected parcel; opens the picker. */
export const ParcelPickerButton = () => {
    const { session } = useSession();
    const { openPicker } = useParcelPicker();
    const name = session?.farm_parcel?.identifier;
    return (
        <Button
            variant={name ? 'outlined' : 'contained'}
            size="small"
            startIcon={<PlaceIcon />}
            onClick={openPicker}
            data-tour="parcel"
            aria-label={name ? `Selected parcel: ${name}. Change parcel` : 'Choose a parcel'}
            sx={{ maxWidth: { xs: 116, sm: 280 }, minHeight: 40, px: { xs: 1, sm: 2 } }}
        >
            <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {name ?? 'Choose parcel'}
            </Box>
        </Button>
    );
};

const ParcelPickerDialog = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
    const theme = useTheme();
    const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
    const { session, setSession } = useSession();

    const { fetchData: fetchParcels, loading, response: parcels, error } = useFetch<FarmParcelModel[]>(
        "proxy/farmcalendar/api/v1/FarmParcels/?format=json",
        { method: 'GET' },
    );
    const { fetchData: fetchFarms, response: farms } = useFetch<FarmModel[]>(
        "proxy/farmcalendar/api/v1/Farm/?format=json",
        { method: 'GET' },
    );

    const load = () => {
        fetchParcels();
        fetchFarms();
    };

    // Load the list only when the picker is first opened (or after a failed attempt).
    useEffect(() => {
        if (open && !parcels && !loading) load();
    }, [open]);

    const farmNamesById = useMemo(() => {
        const byId: Record<string, string> = {};
        for (const farm of Array.isArray(farms) ? farms : []) byId[farm["@id"]] = farm.name;
        return byId;
    }, [farms]);

    const select = (parcel?: FarmParcelModel) => {
        setSession((previous) => previous ? { ...previous, farm_parcel: parcel } : null);
        if (parcel) onClose();
    };

    return (
        <Dialog open={open} onClose={onClose} fullScreen={fullScreen} fullWidth maxWidth="md" aria-labelledby="parcel-picker-title">
            <DialogTitle id="parcel-picker-title">Choose a parcel</DialogTitle>
            <DialogContent>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Pages such as Calendar, Weather and Reports show information for the parcel you choose here.
                </Typography>
                {loading && <Skeleton variant="rectangular" height={240} />}
                {!loading && error && <LoadError what="the parcel list" error={error} onRetry={load} />}
                {!loading && !error && Array.isArray(parcels) && parcels.length === 0 && (
                    <Typography color="text.secondary">No parcels yet. Add one under My farm › Parcels.</Typography>
                )}
                {!loading && !error && Array.isArray(parcels) && parcels.length > 0 && (
                    <ParcelSelectionList
                        parcels={parcels}
                        selectedParcelId={session?.farm_parcel?.["@id"]}
                        f={select}
                        farmNamesById={farmNamesById}
                    />
                )}
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
                {session?.farm_parcel && <Button onClick={() => select(undefined)}>Clear selection</Button>}
                <Button variant="contained" onClick={onClose}>Close</Button>
            </DialogActions>
        </Dialog>
    );
};
