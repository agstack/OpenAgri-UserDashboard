import { Box, ToggleButton, ToggleButtonGroup } from '@mui/material';
import MapOutlinedIcon from '@mui/icons-material/MapOutlined';
import SatelliteAltOutlinedIcon from '@mui/icons-material/SatelliteAltOutlined';

import { MapBackground } from '@utils/mapBackground';

interface MapBackgroundSwitchProps {
    shown: MapBackground;
    onChange: (next: MapBackground) => void;
}

/**
 * "Map | Satellite" in the map's top-right corner, and the Mapbox logo (required with its tiles)
 * in the bottom-left while satellite photos are shown. Place inside a `position: relative` box
 * that wraps the map.
 */
const MapBackgroundSwitch = ({ shown, onChange }: MapBackgroundSwitchProps) => (
    <>
        <ToggleButtonGroup
            exclusive
            size="small"
            value={shown}
            onChange={(_, next: MapBackground | null) => {
                if (next) onChange(next);
            }}
            aria-label="Map background"
            sx={{
                position: 'absolute',
                top: 8,
                right: 8,
                zIndex: 2,
                bgcolor: 'background.paper',
                boxShadow: 2,
                '& .MuiToggleButton-root': {
                    minHeight: 44,
                    px: 1.25,
                    gap: 0.5,
                    textTransform: 'none',
                    fontWeight: 600,
                },
            }}
        >
            <ToggleButton value="map">
                <MapOutlinedIcon fontSize="small" />
                Map
            </ToggleButton>
            <ToggleButton value="satellite">
                <SatelliteAltOutlinedIcon fontSize="small" />
                Satellite
            </ToggleButton>
        </ToggleButtonGroup>
        {shown === 'satellite' && (
            <Box
                component="a"
                href="https://www.mapbox.com/"
                target="_blank"
                rel="noopener noreferrer"
                sx={{ position: 'absolute', left: 8, bottom: 8, zIndex: 2, lineHeight: 0 }}
            >
                <img src="/mapbox-logo.svg" alt="Mapbox" width={88} height={23} />
            </Box>
        )}
    </>
);

export default MapBackgroundSwitch;
