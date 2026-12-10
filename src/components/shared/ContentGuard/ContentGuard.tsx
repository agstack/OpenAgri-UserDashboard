import React from 'react';
import { Button, Card, CardContent, Stack, Typography } from '@mui/material';
import PlaceIcon from '@mui/icons-material/Place';
import { useParcelPicker } from '@contexts/ParcelPickerContext';
import { ContentGuardProps } from './ContentGuard.types';

/** Shows its children only when `condition` holds; otherwise asks for a parcel, with a button to choose one. */
const ContentGuard: React.FC<ContentGuardProps> = ({
    condition,
    message = 'Choose a parcel to see this page',
    title = 'This page shows information for one parcel.',
    children,
}) => {
    const { openPicker } = useParcelPicker();

    if (condition) {
        return <>{children}</>;
    }

    return (
        <Card>
            <CardContent>
                <Stack spacing={2} alignItems="flex-start">
                    <Typography variant="h6" component="p">
                        {message}
                    </Typography>
                    <Typography color="text.secondary">{title}</Typography>
                    <Button variant="contained" startIcon={<PlaceIcon />} onClick={openPicker}>
                        Choose parcel
                    </Button>
                </Stack>
            </CardContent>
        </Card>
    );
};

export default ContentGuard;
