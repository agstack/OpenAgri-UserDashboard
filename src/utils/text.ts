/**
 * A name as shown on screen, with a capital first letter ("potato" → "Potato"). Only for display:
 * the stored name is left as the farmer typed it.
 */
export const capitalise = (text: string | null | undefined): string => {
    const trimmed = (text ?? '').trim();
    return trimmed ? trimmed.charAt(0).toLocaleUpperCase() + trimmed.slice(1) : '';
};
