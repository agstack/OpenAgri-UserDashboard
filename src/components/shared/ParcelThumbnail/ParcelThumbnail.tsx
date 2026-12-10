import { Box, SxProps, Theme } from '@mui/material';
import { useState, useEffect, useMemo } from 'react';
import ParcelBoundaryThumbnail from '@components/shared/ParcelBoundaryThumbnail/ParcelBoundaryThumbnail';
import { parseWKTPolygonRings } from '@utils/wktPolygon';
import { satelliteThumbnailUrl } from '@utils/satelliteThumbnail';
import { useSatelliteAllowed } from '@utils/satelliteConsent';

import placeholder from '/parcel-placeholder.png';

// Session-scoped memo of image URLs that failed to load. Prevents the flicker of
// re-attempting broken images every time a virtualized row is remounted.
const failedImageUrls = new Set<string>();

interface ParcelThumbnailProps {
    depictionUrl?: string;
    wkt?: string;
    identifier?: string;
    size: number;
    sx?: SxProps<Theme>;
}

/**
 * A parcel's picture: its own photo when it has one, else a satellite picture of the field with its
 * boundary (when a Mapbox token is set), else the boundary's outline, else a placeholder.
 */
const ParcelThumbnail: React.FC<ParcelThumbnailProps> = ({ depictionUrl, wkt, identifier, size, sx }) => {
    const trimmedWkt = (wkt || '').trim();
    const satelliteAllowed = useSatelliteAllowed();
    const satelliteUrl = useMemo(
        () => satelliteThumbnailUrl(trimmedWkt, size, satelliteAllowed),
        [trimmedWkt, size, satelliteAllowed],
    );
    const ownPhoto = (depictionUrl || '').trim();
    const trimmedUrl = ownPhoto && !failedImageUrls.has(ownPhoto) ? ownPhoto : (satelliteUrl ?? '');
    const [imgErrored, setImgErrored] = useState<boolean>(() => failedImageUrls.has(trimmedUrl));

    useEffect(() => {
        setImgErrored(failedImageUrls.has(trimmedUrl));
    }, [trimmedUrl]);

    const handleImgError = () => {
        if (trimmedUrl) failedImageUrls.add(trimmedUrl);
        setImgErrored(true);
    };

    const hasValidWkt = useMemo(() => parseWKTPolygonRings(trimmedWkt).length > 0, [trimmedWkt]);
    const showImage = !!trimmedUrl && !imgErrored;
    const showWkt = !showImage && hasValidWkt;

    const containerSx: SxProps<Theme> = {
        width: size,
        height: size,
        borderRadius: 1.5,
        flexShrink: 0,
        display: 'block',
        backgroundColor: 'action.hover',
        boxShadow: 'inset 0 0 0 1px rgba(0, 0, 0, 0.06)',
        ...(sx ?? {}),
    };

    if (showImage) {
        return (
            <Box
                component="img"
                src={trimmedUrl}
                alt={identifier ? `Image of ${identifier}` : 'Parcel image'}
                onError={handleImgError}
                sx={{ ...containerSx, objectFit: 'cover' }}
            />
        );
    }
    if (showWkt) {
        return (
            <Box sx={sx}>
                <ParcelBoundaryThumbnail wkt={trimmedWkt} size={size} />
            </Box>
        );
    }
    return (
        <Box
            component="img"
            src={placeholder}
            alt={identifier ? `Image of ${identifier}` : 'Parcel image'}
            sx={{ ...containerSx, objectFit: 'cover' }}
        />
    );
};

export default ParcelThumbnail;
