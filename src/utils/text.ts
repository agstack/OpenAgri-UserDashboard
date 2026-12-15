/**
 * A name as shown on screen, with a capital first letter ("potato" → "Potato"). Only for display:
 * the stored name is left as the farmer typed it.
 */
export const capitalise = (text: string | null | undefined): string => {
    const trimmed = (text ?? '').trim();
    return trimmed ? trimmed.charAt(0).toLocaleUpperCase() + trimmed.slice(1) : '';
};

/**
 * Compares two labels for an alphabetical list the reader scans: capitals and accents don't separate
 * words that belong together, and numbers in a name count as numbers ("FL-2" before "FL-10").
 */
export const compareLabels = (a: string, b: string): number =>
    (a ?? '').localeCompare(b ?? '', undefined, { numeric: true, sensitivity: 'base' });

/** The items in the order they are shown: alphabetical by the label the reader sees. */
export const sortByLabel = <T>(items: T[], labelOf: (item: T) => string): T[] =>
    [...items].sort((a, b) => compareLabels(labelOf(a), labelOf(b)));
