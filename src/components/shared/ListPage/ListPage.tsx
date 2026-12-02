import { useState } from "react";
import { Box, Button, Card, CardContent, Collapse, InputAdornment, LinearProgress, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import { useSession } from "@contexts/SessionContext";

/**
 * Building blocks of the list page template: a toolbar (search, parcel scope, Add button),
 * an add panel that opens below it, and a count line. The table itself is GenericSortableTable,
 * which turns into cards on phones.
 */

export type ParcelScope = 'parcel' | 'all';

/** The parcel chosen in the header, and whether the list shows only its items (the default) or all. */
export const useParcelScope = () => {
    const { session } = useSession();
    const parcel = session?.farm_parcel;
    const parcelId = parcel?.["@id"]?.split(':').pop() ?? '';
    const [scope, setScope] = useState<ParcelScope>('parcel');
    return {
        scope: parcelId ? scope : 'all' as ParcelScope,
        setScope,
        parcelId,
        parcelName: parcel?.identifier ?? '',
        /** The parcel to filter by, or '' for all. */
        filterParcelId: parcelId && scope === 'parcel' ? parcelId : '',
    };
};

interface ListToolbarProps {
    search?: { value: string; onChange: (value: string) => void; placeholder: string; label: string };
    scope?: { value: ParcelScope; onChange: (value: ParcelScope) => void; parcelName: string };
    /** A choice that narrows the list, e.g. machines of one type. '' is everything. */
    filter?: { label: string; allLabel: string; value: string; options: string[]; onChange: (value: string) => void };
    add?: { label: string; open: boolean; onToggle: () => void };
}

export const ListToolbar = ({ search, scope, filter, add }: ListToolbarProps) => (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
        {search && (
            <TextField
                value={search.value}
                onChange={(e) => search.onChange(e.target.value)}
                placeholder={search.placeholder}
                sx={{ flex: 1, maxWidth: { sm: 480 } }}
                slotProps={{
                    htmlInput: { 'aria-label': search.label },
                    input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> },
                }}
            />
        )}
        <Box sx={{ flex: 1, display: { xs: 'none', sm: 'block' } }} />
        {filter && (filter.options.length > 1 || filter.value) && (
            <TextField
                select
                size="small"
                label={filter.label}
                value={filter.value}
                onChange={(e) => filter.onChange(e.target.value)}
                // Show "All types" in the box when nothing is picked.
                slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
                sx={{ minWidth: 180 }}
            >
                <MenuItem value="">{filter.allLabel}</MenuItem>
                {filter.options.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
            </TextField>
        )}
        {scope && scope.parcelName && (
            // "Show:" says it only filters the list; adding something still asks for its parcel.
            <Stack direction="row" spacing={1} alignItems="center">
                <Typography variant="body2" color="text.secondary" aria-hidden>Show:</Typography>
                <ToggleButtonGroup
                    exclusive
                    size="small"
                    value={scope.value}
                    onChange={(_, value: ParcelScope | null) => value && scope.onChange(value)}
                    aria-label="Which parcels to show"
                >
                    <ToggleButton value="parcel" sx={{ maxWidth: 220, textTransform: 'none' }}>
                        <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{scope.parcelName}</Box>
                    </ToggleButton>
                    <ToggleButton value="all" sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}>All parcels</ToggleButton>
                </ToggleButtonGroup>
            </Stack>
        )}
        {add && (
            <Button
                variant={add.open ? 'outlined' : 'contained'}
                startIcon={add.open ? <CloseIcon /> : <AddIcon />}
                onClick={add.onToggle}
                aria-expanded={add.open}
                sx={{ whiteSpace: 'nowrap' }}
            >
                {add.open ? 'Close form' : add.label}
            </Button>
        )}
    </Stack>
);

export const AddPanel = ({ open, title, children }: { open: boolean; title: string; children: React.ReactNode }) => (
    <Collapse in={open} unmountOnExit>
        <Card>
            <CardContent>
                <Typography variant="h6" component="h2" gutterBottom>{title}</Typography>
                {children}
            </CardContent>
        </Card>
    </Collapse>
);

/** "12 crops on North field" with a thin progress bar while the list reloads. */
export const ListCount = ({ count, singular, plural, where, loading }: { count: number; singular: string; plural: string; where?: string; loading?: boolean }) => (
    <Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
            {count.toLocaleString('en-GB')} {count === 1 ? singular : plural}{where ? ` ${where}` : ''}
        </Typography>
        <Box sx={{ height: 4 }}>{loading && <LinearProgress />}</Box>
    </Box>
);

/** Case-insensitive match of a search text against several fields. */
export const matchesSearch = (query: string, ...fields: (string | null | undefined)[]) => {
    const q = query.trim().toLowerCase();
    return !q || fields.some((f) => f?.toLowerCase().includes(q));
};
