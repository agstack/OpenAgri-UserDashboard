import { useEffect, useState } from "react";
import useFetch from "@hooks/useFetch";

export interface ApiChoice {
    value: string | number;
    display_name: string;
}

/** What Farm Calendar says about one field: its kind ("string", "decimal", "choice", …) and its choices. */
export interface ApiField {
    type?: string;
    required?: boolean;
    max_length?: number;
    choices?: ApiChoice[];
}

interface OptionsResponse {
    actions?: { POST?: Record<string, ApiField> };
}

/**
 * The fields a Farm Calendar endpoint accepts, from an OPTIONS request, so a form can follow the
 * Farm Calendar version that is running (e.g. show the machine type only once Farm Calendar has it).
 * Undefined while asking; an empty object when it can't be told, so forms keep their old behaviour.
 */
const useApiFields = (endpoint: string): Record<string, ApiField> | undefined => {
    const { fetchData, response, error } = useFetch<OptionsResponse>(
        `proxy/farmcalendar/api/v1/${endpoint}/?format=json`,
        { method: 'OPTIONS' },
    );
    const [fields, setFields] = useState<Record<string, ApiField> | undefined>();

    useEffect(() => { fetchData(); }, [endpoint]);
    useEffect(() => {
        if (response) setFields(response.actions?.POST ?? {});
    }, [response]);
    useEffect(() => {
        if (error) setFields({});
    }, [error]);

    return fields;
};

export default useApiFields;

/**
 * Whether the Farm Calendar in use stores a fertiliser's nutrient concentration as text, so an N-P-K
 * ratio such as "15-2-15" fits. Its API has always called the field text while older versions store a
 * number, so the field can't tell; machine types arrived in the same Farm Calendar release, so they do.
 */
export const useNpkConcentration = (): boolean => Boolean(useApiFields('AgriculturalMachines')?.machine_type);
