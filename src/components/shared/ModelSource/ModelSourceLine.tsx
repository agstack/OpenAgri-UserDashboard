import { Link, Typography } from '@mui/material';
import { citationLink, ModelSource, modelSourceSummary } from '@utils/modelSource';

interface ModelSourceLineProps {
    source: ModelSource;
    /** Put before the summary, e.g. "Risk model". */
    prefix?: string;
    /** Say "Source not recorded" when the model has none, instead of showing nothing. */
    showMissing?: boolean;
}

/** One line about where a model comes from, e.g. "Risk model: Agrobit srl, version 2.0 · not field-validated · source". */
const ModelSourceLine: React.FC<ModelSourceLineProps> = ({ source, prefix = 'Model', showMissing = false }) => {
    const summary = modelSourceSummary(source);
    if (!summary && !showMissing) return null;
    const link = citationLink(source.citation);
    return (
        <Typography variant="caption" color="text.secondary" component="p" title={source.citation ?? undefined}>
            {prefix}: {summary ?? 'source not recorded'}
            {link && (
                <>
                    {' · '}
                    <Link href={link} target="_blank" rel="noopener">
                        source
                    </Link>
                </>
            )}
        </Typography>
    );
};

export default ModelSourceLine;
