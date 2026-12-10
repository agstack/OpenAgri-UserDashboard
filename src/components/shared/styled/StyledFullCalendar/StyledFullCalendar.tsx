import enGbLocale from '@fullcalendar/core/locales/en-gb';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import { StyledFullCalendarProps } from './StyledFullCalendar.types';
import { alpha, Box, GlobalStyles, CircularProgress, useMediaQuery, useTheme } from '@mui/material';
import { useCallback, useState } from 'react';
import { DatesSetArg } from '@fullcalendar/core/index.js';

const calendarPlugins = [dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin];
const headerToolbarConfig = {
    left: '',
    center: 'title',
    right: '',
};
const footerToolbarConfig = {
    left: 'prev,next',
    right: 'dayGridMonth,timeGridWeek,timeGridDay,listMonth',
};
// On phones a month grid is cramped: start with a readable list, with the month grid one tap away.
const phoneFooterToolbarConfig = {
    left: 'prev,next',
    right: 'listMonth,dayGridMonth',
};
const BUTTON_TEXT = { month: 'Month', week: 'Week', day: 'Day', list: 'List', today: 'Today' };

const CalendarStyles = () => {
    return (
        <GlobalStyles
            styles={(theme) => ({
                // Border
                '.fc-card-container': {
                    padding: theme.spacing(3),
                    borderRadius: 12,
                    border: `1px solid ${theme.palette.divider}`,
                    backgroundColor: theme.palette.background.paper,
                    minHeight: 720,
                    // Phones show the list view, which needs no fixed tall grid.
                    [theme.breakpoints.down('sm')]: { minHeight: 360, padding: theme.spacing(1.5) },
                    flex: 1,
                    position: 'relative',
                },
                // General styles for the calendar container
                '.fc': {
                    '--fc-border-color': theme.palette.divider,
                    // Lime on light pages; on dark ones lime turns olive, so a blue tint like other selections.
                    '--fc-today-bg-color':
                        theme.palette.mode === 'dark'
                            ? alpha(theme.palette.primary.main, 0.16)
                            : alpha(theme.palette.secondary.main, 0.2),
                    '--fc-highlight-color': alpha(theme.palette.primary.light, 0.2),
                    // FullCalendar's own defaults are light (white page, light grey cells, pale hover).
                    ...(theme.palette.mode === 'dark'
                        ? {
                              '--fc-page-bg-color': theme.palette.background.paper,
                              '--fc-neutral-bg-color': theme.palette.action.hover,
                              '--fc-neutral-text-color': theme.palette.text.secondary,
                              '--fc-list-event-hover-bg-color': theme.palette.action.hover,
                              '--fc-now-indicator-color': theme.palette.error.main,
                          }
                        : {}),
                    color: theme.palette.text.primary,
                },
                // Styles for all buttons in the header
                '.fc .fc-button': {
                    backgroundColor: theme.palette.primary.main,
                    color: theme.palette.primary.contrastText,
                    border: 'none',
                    '&:hover': {
                        backgroundColor: theme.palette.primary.dark,
                    },
                },
                // Active / Selected buttons in the toolbar
                '.fc .fc-button-primary:not(:disabled).fc-button-active, .fc .fc-button-primary:not(:disabled):active':
                    {
                        backgroundColor: theme.palette.primary.dark,
                        color: theme.palette.primary.contrastText,
                    },
                // Events / TODO: possibly change for dynamic event colors
                '.fc-daygrid-block-event': {
                    backgroundColor: theme.palette.primary.main,
                    color: theme.palette.primary.contrastText,
                    borderColor: theme.palette.primary.dark,
                    '&:hover': {
                        backgroundColor: theme.palette.primary.dark,
                        cursor: 'pointer',
                    },
                },
            })}
        />
    );
};

const StyledFullCalendar: React.FC<StyledFullCalendarProps> = ({
    events,
    eventClick,
    onDateRangeChange,
    eventContent,
    loading = false,
    selectable = false,
    select = undefined,
}) => {
    const [dateRange, setDateRange] = useState<{ start: string | null; end: string | null }>({
        start: null,
        end: null,
    });
    const theme = useTheme();
    const isPhone = useMediaQuery(theme.breakpoints.down('sm'));

    const handleDatesSet = useCallback(
        (dates: DatesSetArg) => {
            const newStart = dates.startStr;
            const newEnd = dates.endStr;
            if (dateRange.start !== newStart || dateRange.end !== newEnd) {
                setDateRange({ start: newStart, end: newEnd });
                onDateRangeChange({ start: newStart, end: newEnd });
            }
        },
        [dateRange, onDateRangeChange],
    );

    return (
        <>
            <CalendarStyles />
            <Box className="fc-card-container">
                {/* --- START: LOADING OVERLAY --- */}
                {loading && (
                    <Box
                        sx={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            backgroundColor: (theme) => alpha(theme.palette.background.paper, 0.7),
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            zIndex: 10,
                            borderRadius: (theme) => theme.shape.borderRadius,
                        }}
                    >
                        <CircularProgress />
                    </Box>
                )}
                {/* --- END: LOADING OVERLAY --- */}

                <FullCalendar
                    height={'100%'}
                    locale={enGbLocale}
                    firstDay={1}
                    eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
                    slotLabelFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
                    initialView={isPhone ? 'listMonth' : 'dayGridMonth'}
                    plugins={calendarPlugins}
                    headerToolbar={headerToolbarConfig}
                    footerToolbar={isPhone ? phoneFooterToolbarConfig : footerToolbarConfig}
                    buttonText={BUTTON_TEXT}
                    noEventsContent="Nothing planned in this period."
                    datesSet={handleDatesSet}
                    events={events}
                    eventClick={loading ? undefined : eventClick}
                    dayMaxEventRows={true}
                    eventContent={eventContent}
                    selectable={selectable}
                    select={select}
                />
            </Box>
        </>
    );
};

export default StyledFullCalendar;
