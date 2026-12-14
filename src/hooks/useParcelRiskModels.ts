import { useEffect, useMemo, useState } from 'react';
import useFetch from '@hooks/useFetch';
import { Crop } from '@models/Crop';
import { FarmCropModel } from '@models/FarmCrop';
import { ThreatModel } from '@models/ThreatModel';
import { cropKey, farmCropKeys } from '@utils/riskCrops';

export interface ParcelRiskModels {
    /** True once the parcel's crops and the risk models are known. */
    ready: boolean;
    loading: boolean;
    error: Error | null;
    /** The parcel's crops as people know them ("Durum wheat"). */
    cropNames: string[];
    /** The risk models for those crops. */
    models: ThreatModel[];
    /** Every crop of the pest and disease service, by id (to show each risk model's crop). */
    pdmCropNameById: Map<string, string>;
    reload: () => void;
}

/**
 * The pest and disease risk models that apply to a parcel: those whose crop in the pest and disease
 * service is one of the parcel's crops in Farm Calendar. A wheat field gets no apple scab.
 */
const useParcelRiskModels = (parcelId: string | undefined): ParcelRiskModels => {
    const crops = useFetch<FarmCropModel[]>('proxy/farmcalendar/api/v1/FarmCrops/', { method: 'GET' });
    const pdmCrops = useFetch<Crop[]>('proxy/pdm/api/v1/crop/', { method: 'GET' });
    const threatModels = useFetch<ThreatModel[]>('proxy/pdm/api/v1/threat-model/', { method: 'GET' });

    // The parcel the loaded crops belong to: right after switching parcels the previous parcel's
    // answers are still in memory for a moment and must not count as this parcel's.
    const [requestedFor, setRequestedFor] = useState<string>();

    const reload = () => {
        if (!parcelId) return;
        setRequestedFor(parcelId);
        crops.fetchData({ url: `proxy/farmcalendar/api/v1/FarmCrops/?format=json&parcel=${parcelId}` });
        pdmCrops.fetchData();
        threatModels.fetchData();
    };

    useEffect(() => {
        reload();
    }, [parcelId]);

    const parcelCrops = useMemo(
        () => (Array.isArray(crops.response) ? crops.response : []).filter((c) => !c.status || c.status === 1),
        [crops.response],
    );

    const models = useMemo(() => {
        if (!Array.isArray(pdmCrops.response) || !Array.isArray(threatModels.response)) return [];
        const wanted = new Set(parcelCrops.flatMap((c) => [...farmCropKeys(c)]));
        const cropIds = new Set(pdmCrops.response.filter((c) => wanted.has(cropKey(c.name))).map((c) => c.id));
        return threatModels.response.filter((m) => cropIds.has(m.crop_id));
    }, [parcelCrops, pdmCrops.response, threatModels.response]);

    const cropNames = useMemo(
        () => [...new Set(parcelCrops.map((c) => c.name || c.cropSpecies?.name).filter(Boolean))],
        [parcelCrops],
    );

    const pdmCropNameById = useMemo(
        () => new Map((Array.isArray(pdmCrops.response) ? pdmCrops.response : []).map((c) => [c.id, c.name])),
        [pdmCrops.response],
    );

    return {
        ready:
            requestedFor === parcelId &&
            !crops.loading &&
            Array.isArray(crops.response) &&
            Array.isArray(pdmCrops.response) &&
            Array.isArray(threatModels.response),
        loading: crops.loading || pdmCrops.loading || threatModels.loading,
        error: crops.error || pdmCrops.error || threatModels.error,
        cropNames,
        models,
        pdmCropNameById,
        reload,
    };
};

export default useParcelRiskModels;

/** "durum wheat", "olive and potato", "olive, potato and tomato" */
export const cropList = (names: string[]) => {
    const lower = names.map((n) => n.charAt(0).toLowerCase() + n.slice(1));
    return lower.length <= 1 ? (lower[0] ?? '') : `${lower.slice(0, -1).join(', ')} and ${lower[lower.length - 1]}`;
};
