import { Box, Card, CardContent, Chip, InputAdornment, Link, Stack, TextField, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { HELP_SECTIONS, HelpSection } from './helpContent';
import { EVALUATION_SERVICE } from '@utils/serviceNotice';
import EvaluationNotice from '@components/shared/EvaluationNotice/EvaluationNotice';

/** Space left above a section scrolled to from a link, so the header doesn't cover its title. */
const SCROLL_MARGIN = 88;

const includes = (query: string, ...texts: (string | undefined)[]) =>
    texts.some((text) => text?.toLowerCase().includes(query));

/** The sections, with only what matches the search (a matching title or intro keeps its whole section). */
const filterSections = (query: string): HelpSection[] => {
    if (!query) return HELP_SECTIONS;
    return HELP_SECTIONS.flatMap((section) => {
        if (includes(query, section.title, section.intro)) return [section];
        const terms = section.terms?.filter((t) => includes(query, t.term, t.text));
        const steps = section.steps?.filter((s) => includes(query, s));
        const notes = section.notes?.filter((n) => includes(query, n));
        return terms?.length || steps?.length || notes?.length ? [{ ...section, terms, steps, notes }] : [];
    });
};

const SectionCard = ({ section }: { section: HelpSection }) => (
    <Card id={section.id} sx={{ scrollMarginTop: SCROLL_MARGIN }}>
        <CardContent>
            <Stack
                direction="row"
                spacing={1.5}
                alignItems="center"
                sx={{ mb: 1, '& .MuiSvgIcon-root': { color: 'primary.main' } }}
            >
                {section.icon}
                <Typography variant="h6" component="h2">
                    {section.title}
                </Typography>
            </Stack>
            <Typography sx={{ mb: 2 }}>{section.intro}</Typography>

            {section.steps && section.steps.length > 0 && (
                <Box component="ol" sx={{ m: 0, mb: 2, pl: 3, '& li': { mb: 0.75 } }}>
                    {section.steps.map((step) => (
                        <Typography component="li" key={step}>
                            {step}
                        </Typography>
                    ))}
                </Box>
            )}

            {section.terms && section.terms.length > 0 && (
                <Box
                    component="dl"
                    sx={{
                        m: 0,
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', sm: 'minmax(150px, 220px) 1fr' },
                        columnGap: 3,
                        rowGap: { xs: 0.5, sm: 1.5 },
                        '& dt': { fontWeight: 600, mt: { xs: 1.5, sm: 0 } },
                        '& dd': { m: 0, color: 'text.secondary' },
                    }}
                >
                    {section.terms.map((t) => (
                        <Box key={t.term} sx={{ display: 'contents' }}>
                            <Typography component="dt">{t.term}</Typography>
                            <Typography component="dd">
                                {t.text}
                                {t.link && (
                                    <>
                                        {' '}
                                        <Link href={t.link.href} target="_blank" rel="noopener noreferrer">
                                            {t.link.label}
                                        </Link>
                                    </>
                                )}
                            </Typography>
                        </Box>
                    ))}
                </Box>
            )}

            {section.notes && section.notes.length > 0 && (
                <Box sx={{ mt: section.terms?.length ? 2.5 : 0 }}>
                    <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
                        Good to know
                    </Typography>
                    <Box component="ul" sx={{ m: 0, pl: 3, '& li': { mb: 0.5 } }}>
                        {section.notes.map((note) => (
                            <Typography component="li" key={note} color="text.secondary">
                                {note}
                            </Typography>
                        ))}
                    </Box>
                </Box>
            )}
        </CardContent>
    </Card>
);

/** How the dashboard works and what its words mean, in plain language, with a search. */
const HelpPage = () => {
    const [query, setQuery] = useState('');
    const location = useLocation();
    const q = query.trim().toLowerCase();
    const sections = useMemo(() => filterSections(q), [q]);

    // Open at a section when the address names one (e.g. /help#offline from the offline window).
    useEffect(() => {
        const id = location.hash.slice(1);
        if (id)
            requestAnimationFrame(() =>
                document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
            );
    }, [location.hash]);

    const jumpTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

    return (
        <Stack spacing={2} sx={{ maxWidth: 960 }}>
            <Typography color="text.secondary">
                How the dashboard works and what its words mean, in plain language.
            </Typography>
            {EVALUATION_SERVICE && <EvaluationNotice />}
            <TextField
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search, e.g. ETo, offline or degree days"
                aria-label="Search the help"
                size="small"
                slotProps={{
                    input: {
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon />
                            </InputAdornment>
                        ),
                    },
                }}
            />
            {!q && (
                <Stack direction="row" flexWrap="wrap" gap={1} component="nav" aria-label="Help sections">
                    {HELP_SECTIONS.map((section) => (
                        <Chip
                            key={section.id}
                            icon={section.icon}
                            label={section.title}
                            onClick={() => jumpTo(section.id)}
                            variant="outlined"
                        />
                    ))}
                </Stack>
            )}
            {sections.map((section) => (
                <SectionCard key={section.id} section={section} />
            ))}
            {q && sections.length === 0 && (
                <Typography color="text.secondary">Nothing in the help matches “{query.trim()}”.</Typography>
            )}
        </Stack>
    );
};

export default HelpPage;
