/** Farm Calendar names a parcel's geometry "urn:farmcalendar:Geometry:<Geo ID>". */
const GEOMETRY_PREFIX = 'urn:farmcalendar:Geometry:';

/** The parcel's Geo ID, from its geometry's @id; empty when there is none yet (a new parcel). */
export const parcelGeoId = (geometryId?: string | null): string =>
    geometryId?.startsWith(GEOMETRY_PREFIX) ? geometryId.slice(GEOMETRY_PREFIX.length) : '';

/**
 * Where a Geo ID comes from. When a boundary is drawn or changed, Farm Calendar registers it with the AgStack
 * Asset Registry and stores the registry's ID as "agstack:<id>"; when the registry can't be reached (or isn't
 * set up), it stores an ID of its own, without that prefix.
 */
export type GeoIdSource = 'agstack' | 'local' | 'none';

export const geoIdSource = (geoId: string): GeoIdSource => {
    const id = geoId.trim();
    if (!id) return 'none';
    return id.toLowerCase().startsWith('agstack:') ? 'agstack' : 'local';
};
