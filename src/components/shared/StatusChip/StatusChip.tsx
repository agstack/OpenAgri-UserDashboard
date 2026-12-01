import { Chip } from "@mui/material";
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

export type StatusLevel = 'good' | 'caution' | 'bad' | 'info';

const LOOK: Record<StatusLevel, { color: 'success' | 'warning' | 'error' | 'info'; icon: React.ReactElement }> = {
    good: { color: 'success', icon: <CheckCircleOutlineIcon /> },
    caution: { color: 'warning', icon: <WarningAmberIcon /> },
    bad: { color: 'error', icon: <ErrorOutlineIcon /> },
    info: { color: 'info', icon: <InfoOutlinedIcon /> },
};

/**
 * Go / caution / stop, always with an icon and a word as well as a colour,
 * so it reads for colour-blind users and in bright sunlight.
 */
const StatusChip = ({ level, label, size = 'medium' }: { level: StatusLevel; label: string; size?: 'small' | 'medium' }) => {
    const look = LOOK[level];
    return (
        <Chip
            icon={look.icon}
            label={label}
            size={size}
            color={look.color}
            variant="outlined"
            sx={(theme) => ({
                fontWeight: 600,
                bgcolor: theme.palette[look.color].light,
                borderColor: 'transparent',
                '& .MuiChip-icon': { color: theme.palette[look.color].main },
            })}
        />
    );
};

export default StatusChip;
