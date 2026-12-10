import { ReactNode } from 'react';
import { Box, Chip, Divider, Stack, TextField, TextFieldProps, Typography } from '@mui/material';
import { FarmFieldKey } from './farmFields';

interface FarmDetailsFieldsProps {
    /** Name, value, change handler, required flag and problem text of a field. */
    fieldProps: (key: FarmFieldKey) => TextFieldProps;
    /** Contact and address details may be left empty (their sections are marked optional). */
    detailsOptional: boolean;
}

interface SectionProps {
    title: string;
    hint?: string;
    optional?: boolean;
    children: ReactNode;
}

/** A titled group of fields on a two-column grid (one column on phones), with even gaps. */
const Section = ({ title, hint, optional, children }: SectionProps) => (
    <Box component="section">
        <Stack direction="row" alignItems="center" spacing={1}>
            <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 600 }}>
                {title}
            </Typography>
            {optional && <Chip label="Optional" size="small" variant="outlined" />}
        </Stack>
        {hint && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                {hint}
            </Typography>
        )}
        <Box
            sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                columnGap: 2,
                rowGap: 2.5,
                alignItems: 'start',
                mt: 2,
            }}
        >
            {children}
        </Box>
    </Box>
);

const WIDE = { gridColumn: '1 / -1' };

/**
 * The farm's details in three sections: the farm, its contact and its address. The address
 * fields keep Farm Calendar's names (adminUnitL1 is the country, adminUnitL2 the region, as in
 * Farm Calendar's own examples) under plain labels.
 */
const FarmDetailsFields = ({ fieldProps, detailsOptional }: FarmDetailsFieldsProps) => (
    <Stack spacing={3} divider={<Divider flexItem />}>
        <Section title="Farm">
            <TextField fullWidth label="Farm name" sx={WIDE} {...fieldProps('name')} />
            <TextField fullWidth multiline minRows={3} label="Description" sx={WIDE} {...fieldProps('description')} />
        </Section>
        <Section title="Contact" optional={detailsOptional} hint="Who runs the farm and how to reach them.">
            <TextField fullWidth label="Farm administrator" sx={WIDE} {...fieldProps('administrator')} />
            <TextField fullWidth label="Contact person first name" {...fieldProps('contactPerson.firstname')} />
            <TextField fullWidth label="Contact person last name" {...fieldProps('contactPerson.lastname')} />
            <TextField fullWidth type="tel" label="Telephone" {...fieldProps('telephone')} />
            <TextField fullWidth label="VAT ID" {...fieldProps('vatID')} />
        </Section>
        <Section
            title="Address"
            optional={detailsOptional}
            hint="Where the farm is based. Parcels keep their own location on the map."
        >
            <TextField fullWidth label="Country" {...fieldProps('address.adminUnitL1')} />
            <TextField fullWidth label="Region or province" {...fieldProps('address.adminUnitL2')} />
            <TextField fullWidth label="Municipality" {...fieldProps('address.municipality')} />
            <TextField fullWidth label="Community or village" {...fieldProps('address.community')} />
            <TextField fullWidth label="District or area" {...fieldProps('address.addressArea')} />
            <TextField fullWidth label="Place name" {...fieldProps('address.locatorName')} />
        </Section>
    </Stack>
);

export default FarmDetailsFields;
