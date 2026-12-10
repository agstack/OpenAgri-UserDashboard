import { useState } from 'react';
import { Box, ClickAwayListener, IconButton, Link, Tooltip, Typography } from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { geoIdSource } from '@utils/geoId';
import { ASSET_REGISTRY_URL } from '@utils/serviceNotice';

const ABOUT = {
    agstack: "Registered with the Linux Foundation's AgStack Asset Registry: a unique ID for this field boundary.",
    local: "Not registered with the AgStack Asset Registry yet: the registry couldn't be reached when the boundary was saved, or the parcel is older. It gets a registry ID the next time its boundary is changed.",
};

/**
 * A line under a parcel's Geo ID saying where it comes from: the AgStack Asset Registry (a tick) or a local ID.
 * The info button opens a short explanation with a link, on hover, keyboard focus or a tap.
 */
const GeoIdSource = ({ geoId }: { geoId: string }) => {
    const [open, setOpen] = useState(false);
    const source = geoIdSource(geoId);
    if (source === 'none') return null;
    const registered = source === 'agstack';

    return (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: -0.5, mb: 1 }}>
            {registered && <CheckCircleOutlineIcon fontSize="small" color="success" aria-hidden />}
            <Typography
                variant="body2"
                color={registered ? 'success.main' : 'text.secondary'}
                sx={{ fontWeight: registered ? 600 : 400 }}
            >
                {registered ? 'AgStack Asset Registry' : 'Local ID'}
            </Typography>
            <ClickAwayListener onClickAway={() => setOpen(false)}>
                <span>
                    <Tooltip
                        open={open}
                        onOpen={() => setOpen(true)}
                        onClose={() => setOpen(false)}
                        enterTouchDelay={0}
                        arrow
                        title={
                            <>
                                {ABOUT[source]}{' '}
                                <Link
                                    href={ASSET_REGISTRY_URL}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    color="inherit"
                                    underline="always"
                                >
                                    More about the Asset Registry
                                </Link>
                            </>
                        }
                    >
                        <IconButton
                            size="small"
                            aria-label={registered ? 'About the AgStack Asset Registry' : 'About local IDs'}
                            onClick={() => setOpen(true)}
                        >
                            <InfoOutlinedIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                </span>
            </ClickAwayListener>
        </Box>
    );
};

export default GeoIdSource;
