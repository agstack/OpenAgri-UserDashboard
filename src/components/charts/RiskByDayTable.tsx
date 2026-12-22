import { useMemo } from 'react';
import { rowKey } from '@utils/modelsBehind';
import {
    Box,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography,
} from '@mui/material';
import dayjs from 'dayjs';
import { FuzzyRiskForecastResponse } from '@models/FuzzyRiskForecast';
import StatusChip from '@components/shared/StatusChip/StatusChip';
import { RISK_RANK as RANK, RISK_STATUS as LEVEL } from '@utils/riskClasses';

interface ThreatRow {
    name: string;
    scientific: string;
    /** The model's own key (see rowKey): two models for one pest are two rows. */
    key: string;
    byDate: Record<string, string>;
    worst: number;
}

/**
 * Risk level per threat and day, as returned by the pest and disease service.
 * Threats are listed most serious first; the cell shows the level in words.
 */
const RiskByDayTable = ({ rows }: { rows: FuzzyRiskForecastResponse }) => {
    const { dates, threats, grouped } = useMemo(() => {
        const dateSet = new Set<string>();
        const byThreat = new Map<string, ThreatRow>();
        for (const row of rows) {
            dateSet.add(row.date);
            const name = row.common_name || row.scientific_name;
            const key = rowKey(row);
            const scientific = row.common_name && row.common_name !== row.scientific_name ? row.scientific_name : '';
            const threat = byThreat.get(key) ?? { name, scientific, key, byDate: {}, worst: 0 };
            threat.byDate[row.date] = row.risk_class;
            threat.worst = Math.max(threat.worst, RANK[row.risk_class] ?? 0);
            byThreat.set(key, threat);
        }
        const all = [...byThreat.values()].sort((a, b) => b.worst - a.worst || a.name.localeCompare(b.name));
        // Threats with one and the same unrated status on every day (e.g. "Out of season") go in one line
        // under the table instead of a row each.
        const sameAllPeriod = new Map<string, string[]>();
        const inTable: ThreatRow[] = [];
        for (const threat of all) {
            const classes = new Set(Object.values(threat.byDate));
            const only = classes.size === 1 ? [...classes][0] : undefined;
            if (threat.worst === 0 && only && !RANK[only]) {
                sameAllPeriod.set(only, [...(sameAllPeriod.get(only) ?? []), threat.name]);
            } else {
                inTable.push(threat);
            }
        }
        return { dates: [...dateSet].sort(), threats: inTable, grouped: [...sameAllPeriod.entries()] };
    }, [rows]);

    if (threats.length === 0 && grouped.length === 0) return null;

    return (
        <Stack spacing={1.5}>
            {threats.length > 0 && dates.length > 2 && (
                <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'block', md: 'none' } }}>
                    Swipe the table sideways to see every day.
                </Typography>
            )}
            {threats.length > 0 && (
                <TableContainer
                    sx={{ border: 1, borderColor: 'divider', borderRadius: 2, bgcolor: 'background.paper' }}
                >
                    <Table size="small" aria-label="Risk level by day">
                        <TableHead>
                            <TableRow>
                                <TableCell
                                    sx={{
                                        position: 'sticky',
                                        left: 0,
                                        zIndex: 1,
                                        minWidth: { xs: 112, sm: 150 },
                                        px: { xs: 1, sm: 2 },
                                    }}
                                >
                                    Threat
                                </TableCell>
                                {dates.map((date) => (
                                    <TableCell
                                        key={date}
                                        align="center"
                                        sx={{ whiteSpace: 'nowrap', px: { xs: 0.5, sm: 2 } }}
                                    >
                                        {dayjs(date).format('ddd')}
                                        <br />
                                        {dayjs(date).format('D MMM')}
                                    </TableCell>
                                ))}
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {threats.map((threat) => (
                                <TableRow key={threat.key}>
                                    <TableCell
                                        component="th"
                                        scope="row"
                                        sx={{
                                            position: 'sticky',
                                            left: 0,
                                            zIndex: 1,
                                            bgcolor: 'background.paper',
                                            px: { xs: 1, sm: 2 },
                                        }}
                                    >
                                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                            {threat.name}
                                        </Typography>
                                        {threat.scientific && (
                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                                sx={{ fontStyle: 'italic', display: { xs: 'none', sm: 'block' } }}
                                            >
                                                {threat.scientific}
                                            </Typography>
                                        )}
                                    </TableCell>
                                    {dates.map((date) => {
                                        const level = threat.byDate[date];
                                        return (
                                            <TableCell key={date} align="center" sx={{ px: { xs: 0.5, sm: 2 } }}>
                                                {!level && (
                                                    <Box component="span" sx={{ color: 'text.disabled' }}>
                                                        –
                                                    </Box>
                                                )}
                                                {level && LEVEL[level] && (
                                                    <StatusChip size="small" level={LEVEL[level]} label={level} />
                                                )}
                                                {level && !LEVEL[level] && (
                                                    <Typography
                                                        variant="caption"
                                                        color="text.secondary"
                                                        sx={{ whiteSpace: 'nowrap' }}
                                                    >
                                                        {level}
                                                    </Typography>
                                                )}
                                            </TableCell>
                                        );
                                    })}
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}
            {grouped.map(([status, names]) => (
                <Typography key={status} variant="body2" color="text.secondary">
                    <strong>
                        {status} on every day ({names.length}):
                    </strong>{' '}
                    {names.join(', ')}.
                </Typography>
            ))}
        </Stack>
    );
};

export default RiskByDayTable;
