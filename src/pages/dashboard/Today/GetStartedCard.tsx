import { useEffect } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Card, CardContent, Stack, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import useFetch from '@hooks/useFetch';
import { FarmModel } from '@models/Farm';
import { FarmParcelModel } from '@models/FarmParcel';
import { FarmCropModel } from '@models/FarmCrop';

interface Step {
    done: boolean;
    title: string;
    detail: string;
    to: string;
    action: string;
}

/**
 * For a new account: the three things to set up before the dashboard can say anything useful.
 * Shown on Today only while no parcel is chosen, and only until all three exist.
 */
const GetStartedCard = ({ canAdd }: { canAdd: boolean }) => {
    const farms = useFetch<FarmModel[]>('proxy/farmcalendar/api/v1/Farm/?format=json', { method: 'GET' });
    const parcels = useFetch<FarmParcelModel[]>('proxy/farmcalendar/api/v1/FarmParcels/?format=json', {
        method: 'GET',
    });
    const crops = useFetch<FarmCropModel[]>('proxy/farmcalendar/api/v1/FarmCrops/?format=json', { method: 'GET' });

    useEffect(() => {
        farms.fetchData();
        parcels.fetchData();
        crops.fetchData();
    }, []);

    const count = (r: unknown) => (Array.isArray(r) ? r.length : null);
    const nFarms = count(farms.response);
    const nParcels = count(parcels.response);
    const nCrops = count(crops.response);
    // Wait for all three, and say nothing if any failed: the rest of the page reports errors.
    if (nFarms === null || nParcels === null || nCrops === null) return null;

    const steps: Step[] = [
        {
            done: nFarms > 0,
            title: 'Add your farm',
            detail: 'Name, address and a contact person.',
            to: '/farm-locations/farms',
            action: 'Add farm',
        },
        {
            done: nParcels > 0,
            title: 'Add a parcel',
            detail: 'Draw its boundary on the map so weather and risks are for the right place.',
            to: '/farm-locations/farm-parcels',
            action: 'Add parcel',
        },
        {
            done: nCrops > 0,
            title: 'Add a crop',
            detail: 'What grows on the parcel, used for water needs and risks.',
            to: '/farm-crops',
            action: 'Add crop',
        },
    ];
    if (steps.every((s) => s.done)) return null;
    const next = steps.find((s) => !s.done);

    return (
        <Card sx={{ mb: 2, borderColor: 'primary.main' }}>
            <CardContent>
                <Typography variant="h6" component="h2">
                    Get started
                </Typography>
                <Typography color="text.secondary" sx={{ mb: 2 }}>
                    {steps.filter((s) => s.done).length} of {steps.length} done. Once these are in place, this page
                    shows today's weather, spraying conditions, risks and work for your parcel.
                </Typography>
                <Stack component="ol" spacing={1.5} sx={{ listStyle: 'none', p: 0, m: 0 }}>
                    {steps.map((step) => (
                        <Box
                            component="li"
                            key={step.title}
                            sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}
                        >
                            {step.done ? (
                                <CheckCircleIcon color="success" aria-label="Done" />
                            ) : (
                                <RadioButtonUncheckedIcon color="disabled" aria-label="Not done yet" />
                            )}
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                <Typography
                                    sx={{
                                        fontWeight: 600,
                                        textDecoration: step.done ? 'line-through' : 'none',
                                        color: step.done ? 'text.secondary' : 'text.primary',
                                    }}
                                >
                                    {step.title}
                                </Typography>
                                {!step.done && (
                                    <Typography variant="body2" color="text.secondary">
                                        {step.detail}
                                    </Typography>
                                )}
                            </Box>
                            {!step.done && canAdd && (
                                <Button
                                    component={RouterLink}
                                    to={step.to}
                                    size="small"
                                    variant={step === next ? 'contained' : 'outlined'}
                                >
                                    {step.action}
                                </Button>
                            )}
                        </Box>
                    ))}
                </Stack>
            </CardContent>
        </Card>
    );
};

export default GetStartedCard;
