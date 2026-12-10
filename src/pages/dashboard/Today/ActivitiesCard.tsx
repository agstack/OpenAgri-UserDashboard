import { useEffect, useMemo } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import AddIcon from '@mui/icons-material/Add';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import useFetch from '@hooks/useFetch';
import { FarmCalendarActivityModel } from '@models/FarmCalendarActivity';
import { FarmCalendarActivityTypeModel } from '@models/FarmCalendarActivityType';
import LoadError from '@components/shared/LoadError/LoadError';
import TodayCard from './TodayCard';
import { monthRanges, parcelMonthURL } from '@utils/calendarMonths';

const DAYS = 14;
const SHOWN = 5;

const whenLabel = (start: dayjs.Dayjs) => {
    const day = start.isSame(dayjs(), 'day')
        ? 'Today'
        : start.isSame(dayjs().add(1, 'day'), 'day')
          ? 'Tomorrow'
          : start.format('ddd D MMM');
    return start.format('HH:mm') === '00:00' ? day : `${day}, ${start.format('HH:mm')}`;
};

/** What is planned for the next two weeks on this parcel, and a quick way to log something. */
const ActivitiesCard = ({ parcelId, canAdd }: { parcelId: string; canAdd: boolean }) => {
    const navigate = useNavigate();
    // Whole months, asked for exactly as the calendar and "Prepare for offline use" do, so a month saved
    // for offline use also fills this card. The next two weeks span at most two months.
    const months = monthRanges(dayjs(), dayjs().add(DAYS, 'day'));
    const thisMonth = useFetch<FarmCalendarActivityModel[]>(parcelMonthURL(parcelId, months[0]), { method: 'GET' });
    const nextMonth = useFetch<FarmCalendarActivityModel[]>(parcelMonthURL(parcelId, months[months.length - 1]), {
        method: 'GET',
    });
    const fetchData = () => {
        thisMonth.fetchData();
        if (months.length > 1) nextMonth.fetchData();
    };
    const loading = thisMonth.loading || nextMonth.loading;
    const error = thisMonth.error ?? (months.length > 1 ? nextMonth.error : null);
    const response = useMemo(() => {
        if (!thisMonth.response || (months.length > 1 && !nextMonth.response)) return null;
        const all = [...thisMonth.response, ...(months.length > 1 ? (nextMonth.response ?? []) : [])];
        const seen = new Set<string>();
        return all.filter((activity) => !seen.has(activity['@id']) && seen.add(activity['@id']));
    }, [thisMonth.response, nextMonth.response, months.length]);
    const { fetchData: fetchTypes, response: types } = useFetch<FarmCalendarActivityTypeModel[]>(
        'proxy/farmcalendar/api/v1/FarmCalendarActivityTypes/?format=json',
        { method: 'GET' },
    );

    useEffect(() => {
        fetchData();
    }, [parcelId]);
    useEffect(() => {
        fetchTypes();
    }, []);

    const colourByType = useMemo(() => {
        const byId: Record<string, string> = {};
        for (const type of Array.isArray(types) ? types : []) byId[type['@id'].split(':')[3]] = type.background_color;
        return byId;
    }, [types]);

    const upcoming = useMemo(
        () =>
            (Array.isArray(response) ? response : [])
                .map((activity) => ({ activity, start: dayjs(activity.hasStartDatetime) }))
                .filter(
                    ({ start }) =>
                        start.isValid() &&
                        !start.isBefore(dayjs(), 'day') &&
                        !start.isAfter(dayjs().add(DAYS, 'day'), 'day'),
                )
                .sort((a, b) => a.start.valueOf() - b.start.valueOf()),
        [response],
    );

    return (
        <TodayCard
            icon={<CalendarMonthIcon />}
            title="Coming up"
            to="/farm-calendar"
            linkLabel="Calendar"
            loading={loading}
        >
            {error && <LoadError what="the planned activities" error={error} onRetry={() => fetchData()} />}
            {!error && response && upcoming.length === 0 && (
                <Typography color="text.secondary">Nothing planned for the next two weeks.</Typography>
            )}
            {!error && upcoming.length > 0 && (
                <Stack spacing={1}>
                    {upcoming.slice(0, SHOWN).map(({ activity, start }) => (
                        <Stack key={activity['@id']} direction="row" spacing={1.5} alignItems="center">
                            <Box
                                aria-hidden
                                sx={{
                                    width: 12,
                                    height: 12,
                                    borderRadius: '3px',
                                    flex: 'none',
                                    bgcolor:
                                        colourByType[activity.activityType?.['@id']?.split(':')[3] ?? ''] ||
                                        'primary.main',
                                }}
                            />
                            <Box sx={{ minWidth: 0 }}>
                                <Typography sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                                    {activity.title || 'Untitled activity'}
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                    {whenLabel(start)}
                                </Typography>
                            </Box>
                        </Stack>
                    ))}
                    {upcoming.length > SHOWN && (
                        <Typography variant="body2" color="text.secondary">
                            +{upcoming.length - SHOWN} more in the calendar.
                        </Typography>
                    )}
                </Stack>
            )}
            {canAdd && (
                <Box sx={{ mt: 'auto', pt: 1 }}>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        // The form needs the activity types; pass them as the calendar page does.
                        onClick={() =>
                            navigate('/farm-calendar/register-activity', {
                                state: { activityTypes: Array.isArray(types) ? types : undefined },
                            })
                        }
                    >
                        Log activity
                    </Button>
                </Box>
            )}
        </TodayCard>
    );
};

export default ActivitiesCard;
