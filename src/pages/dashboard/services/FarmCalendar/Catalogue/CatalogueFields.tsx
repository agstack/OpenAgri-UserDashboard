import { useMemo } from 'react';
import { Link } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import SuggestField, { Suggestion } from '@components/shared/SuggestField/SuggestField';
import useCatalogueSearch from './useCatalogueSearch';
import {
    CatalogueEntry,
    CatalogueRef,
    entryId,
    findSameName,
    nameSuggestions,
    sameText,
    valueSuggestions,
} from './catalogueSuggestions';

interface CatalogueFieldProps {
    catalogue: CatalogueRef;
    value: string;
    onChange: (value: string) => void;
    /** The stored value when editing: the catalogue is asked only once the value is changed. */
    saved?: string;
    canEdit?: boolean;
    required?: boolean;
    error?: boolean;
    helperText?: string;
}

/** Whether to ask the catalogue: a new or changed value, in a form that can be edited. */
const isChanged = (value: string, saved: string | undefined, canEdit: boolean) =>
    canEdit && !sameText(value, saved ?? '');

/**
 * Commercial name: matching products from the catalogue while typing (with their active substance), and
 * a notice with a link when the name is already in the catalogue. Only a notice: two products may share a name.
 */
export const CommercialNameField = ({
    catalogue,
    value,
    onChange,
    saved,
    ownId,
    canEdit = true,
    required,
    error,
    helperText,
}: CatalogueFieldProps & {
    /** The entry being edited, which doesn't count as already being in the catalogue. */
    ownId?: string;
}) => {
    const changed = isChanged(value, saved, canEdit);
    const { found, named } = useCatalogueSearch<CatalogueEntry>(catalogue.endpoint, value, {
        active: changed,
        checkName: true,
    });
    const suggestions = useMemo(() => nameSuggestions(found), [found]);
    const existing = changed ? findSameName([...named, ...found], value, ownId) : undefined;
    const notice = existing && (
        <>
            Already in the catalogue.{' '}
            <Link
                component={RouterLink}
                to={`${catalogue.detailPath}/${entryId(existing)}`}
                target="_blank"
                rel="noopener"
                title="Opens in a new tab"
            >
                Open it
            </Link>
        </>
    );
    return (
        <SuggestField
            label="Commercial name"
            name="hasCommercialName"
            value={value}
            onChange={onChange}
            suggestions={suggestions}
            canEdit={canEdit}
            required={required}
            error={error}
            helperText={helperText ?? notice}
        />
    );
};

/** Active substance: the substances of matching catalogue entries while typing; anything can be typed. */
export const ActiveSubstanceField = ({
    catalogue,
    value,
    onChange,
    saved,
    canEdit = true,
    required,
    error,
    helperText,
}: CatalogueFieldProps) => {
    const { found } = useCatalogueSearch<CatalogueEntry>(catalogue.endpoint, value, {
        active: isChanged(value, saved, canEdit),
    });
    const suggestions = useMemo(() => valueSuggestions(found.map((entry) => entry.hasActiveSubstance)), [found]);
    return (
        <SuggestField
            label="Active substance"
            name="hasActiveSubstance"
            value={value}
            onChange={onChange}
            suggestions={suggestions}
            canEdit={canEdit}
            required={required}
            error={error}
            helperText={helperText}
        />
    );
};

/** Targeted towards: a fixed, grouped list, then targets already used in the catalogue that match what is typed. */
export const TargetedTowardsField = ({
    catalogue,
    fixed,
    value,
    onChange,
    saved,
    canEdit = true,
    required,
    error,
    helperText,
}: CatalogueFieldProps & {
    fixed: Suggestion[];
}) => {
    const { found } = useCatalogueSearch<CatalogueEntry>(catalogue.endpoint, value, {
        active: isChanged(value, saved, canEdit),
    });
    const suggestions = useMemo(
        () => [
            ...fixed,
            ...valueSuggestions(
                found.map((entry) => entry.isTargetedTowards),
                'Used in the catalogue',
                fixed.map((s) => s.label),
            ),
        ],
        [fixed, found],
    );
    return (
        <SuggestField
            label="Targeted towards"
            name="isTargetedTowards"
            value={value}
            onChange={onChange}
            suggestions={suggestions}
            canEdit={canEdit}
            required={required}
            error={error}
            helperText={helperText}
        />
    );
};
