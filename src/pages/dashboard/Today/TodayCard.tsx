import { Box, Button, Card, CardContent, Skeleton, Stack, Typography } from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { useNavigate } from 'react-router-dom';
import { ReactNode } from 'react';

interface TodayCardProps {
    icon: ReactNode;
    title: string;
    /** Full page for the details, e.g. "/weather-data". */
    to?: string;
    linkLabel?: string;
    loading?: boolean;
    children?: ReactNode;
}

/** One block on the Today page: a heading, a short answer, and a link to the full page. */
const TodayCard = ({ icon, title, to, linkLabel = 'Details', loading, children }: TodayCardProps) => {
    const navigate = useNavigate();
    return (
        <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                <Stack direction="row" alignItems="center" spacing={1}>
                    <Box sx={{ color: 'primary.main', display: 'flex' }}>{icon}</Box>
                    <Typography variant="h6" component="h2" sx={{ flex: 1 }}>
                        {title}
                    </Typography>
                    {to && (
                        <Button
                            size="small"
                            endIcon={<ChevronRightIcon />}
                            onClick={() => navigate(to)}
                            sx={{ minHeight: 40 }}
                        >
                            {linkLabel}
                        </Button>
                    )}
                </Stack>
                {loading ? (
                    <Stack spacing={1}>
                        <Skeleton variant="text" width="60%" height={36} />
                        <Skeleton variant="text" width="90%" />
                        <Skeleton variant="text" width="75%" />
                    </Stack>
                ) : (
                    children
                )}
            </CardContent>
        </Card>
    );
};

export default TodayCard;
