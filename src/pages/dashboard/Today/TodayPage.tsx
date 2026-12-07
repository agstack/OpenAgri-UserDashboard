import { Box, Card, CardContent, Typography } from '@mui/material';
import dayjs from 'dayjs';
import { useSession } from '@contexts/SessionContext';
import ContentGuard from '@components/shared/ContentGuard/ContentGuard';
import WeatherCard from './WeatherCard';
import SprayCard from './SprayCard';
import RiskCard from './RiskCard';
import ActivitiesCard from './ActivitiesCard';
import WaterCard from './WaterCard';
import GetStartedCard from './GetStartedCard';

/**
 * The home page: what matters today for the chosen parcel, each block linking to its full page.
 * Blocks load separately, so one slow service never holds up the others.
 */
const TodayPage = () => {
    const { session } = useSession();
    const parcel = session?.farm_parcel;
    const parcelId = parcel?.['@id']?.split(':')[3];
    const lat = parcel?.location?.lat;
    const lon = parcel?.location?.long;
    const hasLocation = lat !== null && lat !== undefined && lon !== null && lon !== undefined;

    const can = (code: string, action: 'view' | 'add' = 'view') =>
        session?.services?.find((s) => s.code === code)?.actions.includes(action) ?? false;

    const noLocation = (
        <Card sx={{ height: '100%' }}>
            <CardContent>
                <Typography variant="h6" component="h2" gutterBottom>
                    Weather and spraying
                </Typography>
                <Typography color="text.secondary">
                    This parcel has no location yet. Add it under My farm › Parcels to see the forecast here.
                </Typography>
            </CardContent>
        </Card>
    );

    return (
        <Box>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
                {dayjs().format('dddd D MMMM YYYY')}
                {parcel ? ` · ${parcel.identifier}` : ''}
            </Typography>
            {!parcelId && can('FC') && <GetStartedCard canAdd={can('FC', 'add')} />}
            <ContentGuard
                condition={parcel && parcelId}
                message="Choose a parcel to see today's weather, spraying conditions and risks"
                title="Everything on this page is for the parcel you choose."
            >
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: {
                            xs: '1fr',
                            md: 'repeat(2, minmax(0, 1fr))',
                            xl: 'repeat(3, minmax(0, 1fr))',
                        },
                        gap: 2,
                    }}
                >
                    {can('WD') && (hasLocation ? <WeatherCard lat={lat!} lon={lon!} /> : noLocation)}
                    {can('WD') && hasLocation && <SprayCard lat={lat!} lon={lon!} />}
                    {can('PDM') && parcelId && <RiskCard parcelId={parcelId} />}
                    {can('FC') && parcelId && <ActivitiesCard parcelId={parcelId} canAdd={can('FC', 'add')} />}
                    {can('IRM') && parcelId && <WaterCard parcelId={parcelId} />}
                </Box>
            </ContentGuard>
        </Box>
    );
};

export default TodayPage;
