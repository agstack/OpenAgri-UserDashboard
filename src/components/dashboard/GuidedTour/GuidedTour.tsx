import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, LinearProgress, Modal, Paper, Stack, Typography, useMediaQuery, useTheme } from '@mui/material';
import { useSession } from '@contexts/SessionContext';
import { useParcelPicker } from '@contexts/ParcelPickerContext';
import { buildTourSteps, isShown, TourPlacement } from '@utils/tourSteps';
import GuidedTourContext from '@contexts/GuidedTourContext';

/** Raise when the tour changes enough that everyone should see it again. */
const TOUR_VERSION = 1;
const seenKey = (username: string) => `oa:tour-v${TOUR_VERSION}:${username}`;

type Outcome = 'finished' | 'skipped';

const hasSeen = (username: string): boolean => {
    try {
        return localStorage.getItem(seenKey(username)) !== null;
    } catch {
        // Storage unavailable: better no tour than the same tour on every visit.
        return true;
    }
};

const markSeen = (username: string, outcome: Outcome) => {
    try {
        localStorage.setItem(seenKey(username), outcome);
    } catch {
        // Storage unavailable: nothing to remember it in.
    }
};

/**
 * A short tour of the dashboard for people who are new to it. It starts by itself the first time
 * someone signs in on a device (remembered per user in this browser, nothing is sent anywhere) and
 * can be taken again from the account menu.
 */
export const GuidedTourProvider = ({ children }: { children: ReactNode }) => {
    const { session } = useSession();
    const [open, setOpen] = useState(false);
    const username = session?.profile?.username;
    const servicesKnown = !!session?.services;

    // Wait for the account details, so the tour covers exactly the parts this account can use.
    useEffect(() => {
        if (!username || !servicesKnown || hasSeen(username)) return;
        const timer = window.setTimeout(() => setOpen(true), 800);
        return () => window.clearTimeout(timer);
    }, [username, servicesKnown]);

    const value = useMemo(() => ({ startTour: () => setOpen(true) }), []);

    const close = useCallback(
        (outcome: Outcome) => {
            setOpen(false);
            if (username) markSeen(username, outcome);
        },
        [username],
    );

    return (
        <GuidedTourContext.Provider value={value}>
            {children}
            {open && <GuidedTour onClose={close} />}
        </GuidedTourContext.Provider>
    );
};

interface Area {
    left: number;
    top: number;
    width: number;
    height: number;
}

const CARD_WIDTH = 360;
/** Between the element and the card. */
const GAP = 14;
/** Between the card and the edges of the screen. */
const MARGIN = 12;
/** Space around the element inside the highlight. */
const PAD = 6;

/** Where the card goes: beside the highlighted element where it fits, else at the bottom of the screen. */
const placeCard = (
    spot: Area | null,
    card: { width: number; height: number },
    view: { width: number; height: number },
    preferred: TourPlacement = 'bottom',
): { left: number; top: number } => {
    const clampX = (x: number) => Math.max(MARGIN, Math.min(x, view.width - card.width - MARGIN));
    const clampY = (y: number) => Math.max(MARGIN, Math.min(y, view.height - card.height - MARGIN));
    if (!spot) return { left: clampX((view.width - card.width) / 2), top: clampY((view.height - card.height) / 2) };

    const right = spot.left + spot.width;
    const bottom = spot.top + spot.height;
    const fits: Record<TourPlacement, boolean> = {
        bottom: view.height - bottom - GAP - MARGIN >= card.height,
        top: spot.top - GAP - MARGIN >= card.height,
        right: view.width - right - GAP - MARGIN >= card.width,
    };
    const side = ([preferred, 'bottom', 'top', 'right'] as TourPlacement[]).find((s) => fits[s]);
    const alongX = clampX(spot.left + spot.width / 2 - card.width / 2);
    switch (side) {
        case 'bottom':
            return { left: alongX, top: bottom + GAP };
        case 'top':
            return { left: alongX, top: spot.top - GAP - card.height };
        case 'right':
            return { left: right + GAP, top: clampY(spot.top + spot.height / 2 - card.height / 2) };
        default:
            return { left: alongX, top: view.height - card.height - MARGIN };
    }
};

/** The area that holds all these elements, or null when there are none. */
const outline = (elements: HTMLElement[]): Area | null => {
    if (!elements.length) return null;
    const rects = elements.map((element) => element.getBoundingClientRect());
    const left = Math.min(...rects.map((r) => r.left));
    const top = Math.min(...rects.map((r) => r.top));
    return {
        left,
        top,
        width: Math.max(...rects.map((r) => r.right)) - left,
        height: Math.max(...rects.map((r) => r.bottom)) - top,
    };
};

const visuallyHidden = {
    position: 'absolute',
    width: 1,
    height: 1,
    overflow: 'hidden',
    clip: 'rect(0 0 0 0)',
    whiteSpace: 'nowrap',
} as const;

const MOTION = '250ms ease';

/** The overlay: the page dimmed except for one element, and a card saying what it does. */
const GuidedTour = ({ onClose }: { onClose: (outcome: Outcome) => void }) => {
    const { session } = useSession();
    const theme = useTheme();
    const compact = useMediaQuery(theme.breakpoints.down('md'));
    const { openPicker } = useParcelPicker();

    const steps = useMemo(() => buildTourSteps({ session, compact }), [session, compact]);

    // The step is kept by name, so it survives the list changing (e.g. turning a tablet);
    // if it's no longer there, the tour carries on from the same position.
    const [position, setPosition] = useState<{ id?: string; index: number }>({ index: 0 });
    const found = steps.findIndex((s) => s.id === position.id);
    const index = found !== -1 ? found : Math.min(position.index, steps.length - 1);
    const step = steps[index];
    const first = index === 0;
    const last = index === steps.length - 1;

    const goTo = useCallback(
        (next: number) => {
            if (next >= 0 && next < steps.length) setPosition({ id: steps[next].id, index: next });
        },
        [steps],
    );

    // Follow the elements as the page moves (scrolling, resizing, the sidebar opening).
    const [spot, setSpot] = useState<Area | null>(null);
    const [view, setView] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));
    useEffect(() => {
        if (!step) return;
        let elements = step.target?.() ?? [];
        elements[0]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        let lastSeen = '';
        let frame = 0;
        const track = () => {
            if (step.target && !elements.every(isShown)) elements = step.target();
            const r = outline(elements.filter(isShown));
            const seen = `${r ? [r.left, r.top, r.width, r.height].join() : '-'}|${window.innerWidth}x${window.innerHeight}`;
            if (seen !== lastSeen) {
                lastSeen = seen;
                setSpot(
                    r && { left: r.left - PAD, top: r.top - PAD, width: r.width + 2 * PAD, height: r.height + 2 * PAD },
                );
                setView({ width: window.innerWidth, height: window.innerHeight });
            }
            frame = requestAnimationFrame(track);
        };
        track();
        return () => cancelAnimationFrame(frame);
    }, [step]);

    // The card's own size, to place it without running off the screen.
    const [cardSize, setCardSize] = useState({ width: CARD_WIDTH, height: 220 });
    const cardRef = useRef<HTMLDivElement | null>(null);
    const measureCard = useCallback((card: HTMLDivElement | null) => {
        cardRef.current = card;
        if (!card) return;
        const measure = () =>
            setCardSize((size) =>
                size.width === card.offsetWidth && size.height === card.offsetHeight
                    ? size
                    : { width: card.offsetWidth, height: card.offsetHeight },
            );
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(card);
        return () => observer.disconnect();
    }, []);

    // Keep the keyboard on the card's buttons: on opening (the overlay first focuses itself, a closing
    // menu hands focus back to its button) and when the focused button goes away (Back on the first step).
    const primaryRef = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        const frame = requestAnimationFrame(() => {
            const card = cardRef.current;
            const active = document.activeElement;
            if (card && (!card.contains(active) || active === card)) primaryRef.current?.focus();
        });
        return () => cancelAnimationFrame(frame);
    }, [index]);

    if (!step) return null;

    const next = () => {
        if (!last) {
            goTo(index + 1);
            return;
        }
        onClose('finished');
        if (step.choosesParcel) openPicker();
    };

    const onKeyDown = (event: React.KeyboardEvent) => {
        if (event.key === 'ArrowRight' && !last) goTo(index + 1);
        if (event.key === 'ArrowLeft') goTo(index - 1);
    };

    const pointed = step.target ? spot : null;
    const card = placeCard(pointed, cardSize, view, step.placement);
    // A message without an element: the highlight shrinks to nothing in the middle, so everything is dimmed.
    const highlight = pointed ?? { left: view.width / 2, top: view.height / 2, width: 0, height: 0 };
    const primaryLabel = first ? 'Show me around' : !last ? 'Next' : step.choosesParcel ? 'Choose parcel' : 'Finish';

    return (
        <Modal
            open
            hideBackdrop
            onClose={(_, reason) => {
                if (reason === 'escapeKeyDown') onClose('skipped');
            }}
        >
            <Box onKeyDown={onKeyDown} sx={{ position: 'fixed', inset: 0, outline: 'none' }}>
                <Box
                    aria-hidden
                    sx={{
                        position: 'fixed',
                        ...highlight,
                        borderRadius: 3,
                        pointerEvents: 'none',
                        boxShadow: '0 0 0 200vmax rgba(12, 20, 16, 0.6)',
                        outline: pointed ? '3px solid' : 'none',
                        outlineColor: 'primary.light',
                        transition: `left ${MOTION}, top ${MOTION}, width ${MOTION}, height ${MOTION}`,
                        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
                    }}
                />
                <Paper
                    ref={measureCard}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="tour-title"
                    aria-describedby="tour-body"
                    elevation={8}
                    sx={{
                        position: 'fixed',
                        left: card.left,
                        top: card.top,
                        width: `min(${CARD_WIDTH}px, calc(100vw - ${2 * MARGIN}px))`,
                        borderRadius: 2,
                        overflow: 'hidden',
                        transition: `left ${MOTION}, top ${MOTION}`,
                        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
                    }}
                >
                    <LinearProgress
                        variant="determinate"
                        value={((index + 1) / steps.length) * 100}
                        aria-hidden
                        sx={{ height: 4 }}
                    />
                    <Box sx={{ p: 2.5, pb: 2 }}>
                        <Box aria-live="polite">
                            <Stack direction="row" justifyContent="space-between" alignItems="baseline" spacing={2}>
                                <Typography
                                    id="tour-title"
                                    variant="h6"
                                    component="h2"
                                    sx={{ fontWeight: 600, lineHeight: 1.3 }}
                                >
                                    {step.title}
                                </Typography>
                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    sx={{ flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}
                                >
                                    <Box component="span" sx={visuallyHidden}>
                                        Step {index + 1} of {steps.length}
                                    </Box>
                                    <span aria-hidden>
                                        {index + 1} / {steps.length}
                                    </span>
                                </Typography>
                            </Stack>
                            <Typography id="tour-body" color="text.secondary" sx={{ mt: 1, whiteSpace: 'pre-line' }}>
                                {step.body}
                            </Typography>
                        </Box>
                        {/* On a narrow phone the buttons may take two rows; their labels never break. */}
                        <Box
                            sx={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                gap: 1,
                                mt: 2.5,
                                '& .MuiButton-root': { minHeight: 44, whiteSpace: 'nowrap' },
                            }}
                        >
                            {(!last || step.choosesParcel) && (
                                <Button onClick={() => onClose(last ? 'finished' : 'skipped')} sx={{ ml: -1 }}>
                                    {last ? 'Later' : 'Skip tour'}
                                </Button>
                            )}
                            {/* Back and the main button stay together on the right, also when they wrap. */}
                            <Box sx={{ display: 'flex', gap: 1, ml: 'auto' }}>
                                {!first && <Button onClick={() => goTo(index - 1)}>Back</Button>}
                                <Button ref={primaryRef} variant="contained" autoFocus onClick={next}>
                                    {primaryLabel}
                                </Button>
                            </Box>
                        </Box>
                    </Box>
                </Paper>
            </Box>
        </Modal>
    );
};
