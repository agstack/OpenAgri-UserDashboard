import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, MenuItem, Select, Stack, TextField, Typography } from '@mui/material';

import {
    AREA_UNITS, AreaUnit, boundaryAreaM2, formatArea, inUnitText, sameArea, squareMetresText, toSquareMetres,
} from '@utils/parcelArea';

interface ParcelAreaFieldProps {
    /** The area in square metres, as text: what Farm Calendar stores. */
    value: string;
    onChange: (squareMetres: string) => void;
    /** The parcel boundary (WKT); its measured area fills the field. */
    boundaryWkt: string;
    readOnly?: boolean;
    required?: boolean;
    error?: boolean;
    /** A validation problem, shown instead of the hints. */
    helperText?: string;
}

const UNIT_KEY = 'oa:area-unit';

const savedUnit = (): AreaUnit => {
    try {
        const unit = localStorage.getItem(UNIT_KEY);
        return unit && unit in AREA_UNITS ? (unit as AreaUnit) : 'm2';
    } catch {
        return 'm2';
    }
};

/**
 * The parcel's area, in the unit the farmer prefers. It follows the drawn boundary until the farmer
 * types a figure of their own (for example the official one); then a "Use this" link offers the
 * boundary's area instead. A saved area that already matches the boundary keeps following it.
 */
const ParcelAreaField = ({ value, onChange, boundaryWkt, readOnly = false, required, error, helperText }: ParcelAreaFieldProps) => {
    const [unit, setUnit] = useState<AreaUnit>(savedUnit);
    const [text, setText] = useState('');
    // null: not decided yet; false: follows the boundary; true: the farmer's own figure.
    const [ownFigure, setOwnFigure] = useState<boolean | null>(null);

    const measured = useMemo(() => boundaryAreaM2(boundaryWkt), [boundaryWkt]);
    const current = toSquareMetres(value, 'm2');

    const valueRef = useRef(value);
    valueRef.current = value;
    const ownFigureRef = useRef(ownFigure);
    ownFigureRef.current = ownFigure;
    const onChangeRef = useRef(onChange);
    onChangeRef.current = onChange;

    // Show the stored value in the chosen unit, without disturbing what is being typed.
    useEffect(() => {
        if (!value.trim()) {
            setText('');
            return;
        }
        const squareMetres = toSquareMetres(value, 'm2');
        if (squareMetres === null) return;
        setText((shown) => {
            const shownSquareMetres = toSquareMetres(shown, unit);
            return shownSquareMetres !== null && Math.abs(shownSquareMetres - squareMetres) < 0.01 ? shown : inUnitText(squareMetres, unit);
        });
    }, [value, unit]);

    // Follow the boundary while the area is not the farmer's own figure.
    useEffect(() => {
        if (readOnly) return;
        if (measured === null) {
            if (!valueRef.current.trim()) setOwnFigure(null);
            return;
        }
        let own = ownFigureRef.current;
        if (own === null) {
            const saved = toSquareMetres(valueRef.current, 'm2');
            own = saved !== null && !sameArea(saved, measured);
            setOwnFigure(own);
        }
        if (!own) {
            const next = squareMetresText(Math.round(measured));
            if (next !== valueRef.current) onChangeRef.current(next);
        }
    }, [measured, readOnly]);

    const handleType = (event: React.ChangeEvent<HTMLInputElement>) => {
        const typed = event.target.value;
        setText(typed);
        setOwnFigure(true);
        if (unit === 'm2') {
            onChange(typed);
            return;
        }
        const squareMetres = toSquareMetres(typed, unit);
        // Text that isn't a number goes up as typed, so the form can say what is wrong with it.
        onChange(squareMetres === null ? typed : squareMetresText(squareMetres));
    };

    const chooseUnit = (next: AreaUnit) => {
        setUnit(next);
        try {
            localStorage.setItem(UNIT_KEY, next);
        } catch {
            // Storage unavailable: the unit just isn't remembered.
        }
        if (current !== null) setText(inUnitText(current, next));
    };

    const applyBoundary = () => {
        if (measured === null) return;
        setOwnFigure(false);
        onChange(squareMetresText(Math.round(measured)));
    };

    const following = ownFigure === false && measured !== null;
    const other = current === null ? null : unit === 'm2' ? formatArea(current, 'ha') : formatArea(current, 'm2');
    const hint = helperText ?? ([other && `= ${other}`, following && 'Calculated from the boundary; type to use your own figure.']
        .filter(Boolean).join(' · ') || undefined);
    const offerBoundary = measured !== null && !following && (current === null || !sameArea(current, measured));

    return (
        <Box sx={{ width: '100%', minWidth: 0 }}>
            {/* No margin of its own: the forms space their fields, and in a row they line up with the field beside it. */}
            <TextField
                fullWidth
                label="Area"
                name="area"
                value={text}
                onChange={handleType}
                required={required}
                error={error}
                helperText={hint}
                slotProps={{
                    htmlInput: { inputMode: 'decimal' },
                    input: {
                        readOnly,
                        endAdornment: (
                            <Select
                                variant="standard"
                                disableUnderline
                                value={unit}
                                onChange={(event) => chooseUnit(event.target.value as AreaUnit)}
                                inputProps={{ 'aria-label': 'Area unit' }}
                                sx={{ minWidth: 72, fontWeight: 600 }}
                            >
                                {(Object.keys(AREA_UNITS) as AreaUnit[]).map((key) => (
                                    <MenuItem key={key} value={key}>{AREA_UNITS[key].label}</MenuItem>
                                ))}
                            </Select>
                        ),
                    },
                }}
            />
            {offerBoundary && (
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ mt: -0.5 }}>
                    <Typography variant="body2" color="text.secondary">
                        The boundary measures {formatArea(measured, unit)}
                        {unit === 'm2' ? ` (${formatArea(measured, 'ha')})` : ` (${formatArea(measured, 'm2')})`}.
                    </Typography>
                    {!readOnly && <Button size="small" onClick={applyBoundary}>Use this</Button>}
                </Stack>
            )}
        </Box>
    );
};

export default ParcelAreaField;
