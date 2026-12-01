import GenericSnackbar from "@components/shared/GenericSnackbar/GenericSnackbar";
import useSnackbar from "@hooks/useSnackbar";
import { Box, Button, Chip, Stack } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { useEffect, useMemo, useState } from "react";
import { EventInput } from '@fullcalendar/core';
import useFetch from "@hooks/useFetch";
import { FarmCalendarActivityModel } from "@models/FarmCalendarActivity";
import { useNavigate, useOutletContext } from "react-router-dom";
import StyledFullCalendar from "@components/shared/styled/StyledFullCalendar/StyledFullCalendar";
import dayjs from "dayjs";
import { useSession } from "@contexts/SessionContext";
import ContentGuard from "@components/shared/ContentGuard/ContentGuard";
import { FarmCalendarActivityTypeModel } from "@models/FarmCalendarActivityType";
import { ServiceContextType } from "@layouts/services/FarmCalendarLayout";

const FarmCalendarPage = () => {
    const { actions } = useOutletContext<ServiceContextType>();
    const canAdd = actions.includes('add');

    const navigate = useNavigate();

    const [dateRange, setDateRange] = useState<{ start: string | null, end: string | null }>({ start: null, end: null });

    const [activityTypes, setActivityTypes] = useState<FarmCalendarActivityTypeModel[]>([]);

    const { session } = useSession();

    const [activities, setActivities] = useState<FarmCalendarActivityModel[]>([]);
    const [activitiesError, setActivitiesError] = useState<Error | null>(null);
    const [activitiesLoading, setActivitiesLoading] = useState(false);

    const fetchActivitiesByMonth = async () => {
        if (!dateRange.start || !dateRange.end || !session?.farm_parcel || !session.user.token) return;
        const parcelId = session.farm_parcel["@id"].split(':')[3];
        const apiUrl = (window as any).env?.VITE_API_URL ?? import.meta.env.VITE_API_URL;
        const months: { from: string; to: string }[] = [];
        let cursor = dayjs(dateRange.start).startOf('month');
        const end = dayjs(dateRange.end).endOf('month');
        while (cursor.isBefore(end) || cursor.isSame(end, 'month')) {
            months.push({
                from: cursor.startOf('month').format('YYYY-MM-DD'),
                to: cursor.endOf('month').format('YYYY-MM-DD'),
            });
            cursor = cursor.add(1, 'month');
        }
        setActivitiesError(null);
        setActivitiesLoading(true);
        try {
            const responses = await Promise.all(months.map(m =>
                fetch(`${apiUrl}proxy/farmcalendar/api/v1/FarmCalendarActivities/?parcel=${parcelId}&format=json&fromDate=${m.from}&toDate=${m.to}`, {
                    headers: { Authorization: `Bearer ${session.user.token}` },
                }).then(r => r.ok ? r.json() as Promise<FarmCalendarActivityModel[]> : Promise.reject(new Error(`HTTP ${r.status}`)))
            ));
            const merged = responses.flat();
            const seen = new Set<string>();
            const deduped = merged.filter(a => {
                if (seen.has(a["@id"])) return false;
                seen.add(a["@id"]);
                return true;
            });
            setActivities(deduped);
        } catch (err) {
            setActivitiesError(err as Error);
        } finally {
            setActivitiesLoading(false);
        }
    };

    const { fetchData: activityTypesFetchData, response: activityTypesResponse, error: activityTypesError } = useFetch<FarmCalendarActivityTypeModel[]>(
        `proxy/farmcalendar/api/v1/FarmCalendarActivityTypes/?format=json`,
        {
            method: 'GET',
        }
    );

    const { snackbarState, showSnackbar, closeSnackbar } = useSnackbar();

    useEffect(() => {
        activityTypesFetchData();
    }, [])

    useEffect(() => {
        if (activityTypesResponse) {
            setActivityTypes(activityTypesResponse);
        }
    }, [activityTypesResponse])

    useEffect(() => {
        if (activityTypesError) {
            showSnackbar('error', `Couldn't load the activity types. ${activityTypesError?.message ?? ''}`);
        }
    }, [activityTypesError])

    useEffect(() => {
        if (dateRange.start && dateRange.end && session?.farm_parcel) {
            fetchActivitiesByMonth();
        }
    }, [session?.farm_parcel, dateRange])

    useEffect(() => {
        if (activitiesError) {
            showSnackbar('error', `Couldn't load the activities. ${activitiesError?.message ?? ''}`);
        }
    }, [activitiesError])

    // Activity types by their UUID (the last part of the "urn:farmcalendar:...:<uuid>" id),
    // so each calendar entry gets the colours set for its type.
    const activityTypesById = useMemo(() => {
        const byId: Record<string, FarmCalendarActivityTypeModel> = {};
        for (const type of activityTypes) byId[type["@id"].split(":")[3]] = type;
        return byId;
    }, [activityTypes]);

    // Colour key: the activity types that appear in the period shown.
    const legend = useMemo(() => {
        const seen = new Map<string, { id: string; name: string; colour: string }>();
        for (const activity of activities) {
            const id = activity.activityType?.["@id"]?.split(":")[3];
            const type = id ? activityTypesById[id] : undefined;
            if (type && !seen.has(id!)) seen.set(id!, { id: id!, name: type.name, colour: type.background_color || '#2B64A8' });
        }
        return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
    }, [activities, activityTypesById]);

    const calendarEvents = useMemo(() => {
        return activities.map((event): EventInput => {
            const type = activityTypesById[event.activityType?.["@id"]?.split(":")[3] ?? ""];
            return {
                id: event['@id'],
                title: event.title,
                start: event.hasStartDatetime,
                end: event.hasEndDatetime,
                backgroundColor: type?.background_color || undefined,
                borderColor: type?.border_color || undefined,
                textColor: type?.text_color || undefined,
                extendedProps: {
                    details: event.details,
                    activityType: event.activityType,
                }
            };
        });
    }, [activities, activityTypesById]);

    return (
        <>
            <ContentGuard condition={session?.farm_parcel}>
                <>
                    {canAdd && (
                        <Stack direction="row" spacing={2} sx={{ marginBottom: 2 }}>
                            <Button
                                onClick={() => navigate('register-activity', { state: { activityTypes: activityTypes } })}
                                startIcon={<AddIcon />}
                                variant="contained">
                                Log activity
                            </Button>
                        </Stack>
                    )}
                    <StyledFullCalendar
                        events={calendarEvents}
                        eventClick={
                            (info) => {
                                const api = activityTypes.find(a => { return a["@id"].split(":")[3] === info.event.extendedProps.activityType["@id"].split(":")[3] })?.activity_endpoint
                                navigate(`edit-activity/${info.event.id.split(":")[3]}`, { state: { api: api, activityTypes: activityTypes } })
                            }
                        }
                        onDateRangeChange={setDateRange}
                        loading={activitiesLoading}
                    />
                    {legend.length > 0 && (
                        <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 2 }} aria-label="Colour key">
                            {legend.map((type) => (
                                <Chip
                                    key={type.id}
                                    variant="outlined"
                                    label={type.name}
                                    icon={<Box component="span" sx={{ width: 12, height: 12, borderRadius: '3px', bgcolor: type.colour, ml: '8px !important' }} />}
                                />
                            ))}
                        </Stack>
                    )}
                </>
            </ContentGuard>
            <GenericSnackbar
                type={snackbarState.type}
                message={snackbarState.message}
                open={snackbarState.open}
                onClose={closeSnackbar}
            />
        </>
    )
}

export default FarmCalendarPage;