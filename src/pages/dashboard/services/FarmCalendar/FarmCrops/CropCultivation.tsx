import useFetch from '@hooks/useFetch';
import { EndCultivationActivityModel, StartCultivationActivityModel } from '@models/FarmCalendarActivities';
import { Button, Card, CardContent, Stack, Typography } from '@mui/material';
import dayjs from 'dayjs';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

/** Farm Calendar's built-in Start and End of cultivation types: the same IDs on every installation. */
export const START_OF_CULTIVATION_TYPE = '00000000-0000-0000-0000-000000000017';
export const END_OF_CULTIVATION_TYPE = '00000000-0000-0000-0000-000000000018';

type CultivationRecord = StartCultivationActivityModel | EndCultivationActivityModel;

/** The most recent record by date, if any. */
const latest = (records: CultivationRecord[] | undefined) =>
    (Array.isArray(records) ? records : [])
        .filter((record) => dayjs(record.hasStartDatetime).isValid())
        .sort((a, b) => dayjs(b.hasStartDatetime).valueOf() - dayjs(a.hasStartDatetime).valueOf())[0];

const day = (date: string) => dayjs(date).format('D MMMM YYYY');

interface CropCultivationProps {
    cropId: string;
    /** The crop's parcel, to fill in when logging from here. */
    parcelId: string;
    canAdd: boolean;
}

/** When this crop's cultivation started and ended, from Farm Calendar's Start/End of cultivation records. */
const CropCultivation = ({ cropId, parcelId, canAdd }: CropCultivationProps) => {
    const navigate = useNavigate();
    const {
        fetchData: fetchStarts,
        response: starts,
        error: startsError,
    } = useFetch<CultivationRecord[]>(
        `proxy/farmcalendar/api/v1/StartCultivationActivities/?format=json&crop=${cropId}`,
        { method: 'GET' },
    );
    const {
        fetchData: fetchEnds,
        response: ends,
        error: endsError,
    } = useFetch<CultivationRecord[]>(
        `proxy/farmcalendar/api/v1/EndCultivationActivities/?format=json&crop=${cropId}`,
        { method: 'GET' },
    );

    useEffect(() => {
        fetchStarts();
        fetchEnds();
    }, [cropId]); // eslint-disable-line react-hooks/exhaustive-deps

    // An older Farm Calendar without these record types: leave the section out.
    if (startsError || endsError) return null;
    if (starts === undefined || ends === undefined) return null;

    const start = latest(starts);
    const lastEnd = latest(ends);
    // An end dated before the latest start belongs to an earlier season.
    const end =
        lastEnd && start && dayjs(lastEnd.hasStartDatetime).isBefore(dayjs(start.hasStartDatetime))
            ? undefined
            : lastEnd;
    const season = start?.cultivationSeason ? ` (season ${start.cultivationSeason})` : '';

    let summary = 'No start of cultivation recorded for this crop yet.';
    if (start && end) summary = `Started ${day(start.hasStartDatetime)}${season}, ended ${day(end.hasStartDatetime)}.`;
    else if (start) summary = `Started ${day(start.hasStartDatetime)}${season}. Not ended yet.`;
    else if (end) summary = `Ended ${day(end.hasStartDatetime)}.`;

    const log = (activityTypeId: string) =>
        navigate('/farm-calendar/register-activity', { state: { activityTypeId, cropId, parcelId } });

    return (
        <Card>
            <CardContent>
                <Typography variant="h6" component="h2">
                    Cultivation
                </Typography>
                <Typography sx={{ mt: 0.5 }}>{summary}</Typography>
                {canAdd && (
                    <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                        {(!start || end) && (
                            <Button variant="outlined" onClick={() => log(START_OF_CULTIVATION_TYPE)}>
                                Log start of cultivation
                            </Button>
                        )}
                        {start && !end && (
                            <Button variant="outlined" onClick={() => log(END_OF_CULTIVATION_TYPE)}>
                                Log end of cultivation
                            </Button>
                        )}
                    </Stack>
                )}
            </CardContent>
        </Card>
    );
};

export default CropCultivation;
