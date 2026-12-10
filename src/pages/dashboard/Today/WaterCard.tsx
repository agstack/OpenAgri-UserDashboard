import { useEffect, useMemo } from 'react';
import { Stack, Typography } from '@mui/material';
import WaterDropIcon from '@mui/icons-material/WaterDrop';
import dayjs from 'dayjs';
import useFetch from '@hooks/useFetch';
import { EToCalculation } from '@models/EToCalculation';
import LoadError from '@components/shared/LoadError/LoadError';
import TodayCard from './TodayCard';

const DAYS = 7;

/**
 * Reference evapotranspiration (ETo) over the last week, as a plain number.
 * It is not an irrigation instruction: rain, soil and the actual crop matter too.
 */
const WaterCard = ({ parcelId }: { parcelId: string }) => {
    const to = dayjs().subtract(1, 'day');
    const from = to.subtract(DAYS - 1, 'day');
    const { fetchData, loading, response, error } = useFetch<EToCalculation>(
        `proxy/irrigation/api/v1/eto/calculate-gk/?parcel_id=${parcelId}&from_date=${from.format('YYYY-MM-DD')}&to_date=${to.format('YYYY-MM-DD')}&formatting=JSON`,
        { method: 'GET' },
    );

    useEffect(() => {
        fetchData();
    }, [parcelId]);

    const { total, days } = useMemo(() => {
        const values = (response?.calculations ?? []).map((c) => Number(c.value)).filter((v) => Number.isFinite(v));
        return { total: values.reduce((sum, v) => sum + v, 0), days: values.length };
    }, [response]);

    return (
        <TodayCard
            icon={<WaterDropIcon />}
            title="Water use"
            to="/eto-calculator"
            linkLabel="Crop water need"
            loading={loading}
        >
            {error && <LoadError what="the water use figures" error={error} onRetry={() => fetchData()} />}
            {!error && response && days === 0 && (
                <Typography color="text.secondary">No water use figures are available for this parcel yet.</Typography>
            )}
            {!error && days > 0 && (
                <Stack spacing={1}>
                    <Typography component="p" sx={{ fontSize: '2.5rem', fontWeight: 700, lineHeight: 1 }}>
                        {total.toFixed(0)} mm
                    </Typography>
                    <Typography>
                        Reference evapotranspiration (ETo) over the last {days === 1 ? 'day' : `${days} days`} (
                        {from.format('D MMM')}–{to.format('D MMM')}): the water a standard grass surface would lose. A
                        crop's own use can differ.
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        About {(total / days).toFixed(1)} mm a day. Check rain and soil moisture before irrigating.
                    </Typography>
                </Stack>
            )}
        </TodayCard>
    );
};

export default WaterCard;
