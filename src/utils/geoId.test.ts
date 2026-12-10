import { describe, expect, it } from 'vitest';
import { geoIdSource, parcelGeoId } from './geoId';

const REGISTERED = 'agstack:a6431e977ead79a801fa5be266dc3d50daf1125080b413d8e2fbf6a2c2139eae';

describe('parcelGeoId', () => {
    it("reads the Geo ID from the geometry's @id", () => {
        expect(parcelGeoId(`urn:farmcalendar:Geometry:${REGISTERED}`)).toBe(REGISTERED);
        expect(parcelGeoId('urn:farmcalendar:Geometry:3f1c2a9e-5b7d-5e1a-9c3b-1d2e3f4a5b6c')).toBe(
            '3f1c2a9e-5b7d-5e1a-9c3b-1d2e3f4a5b6c',
        );
    });

    it('is empty for a parcel without a geometry or with another kind of @id', () => {
        expect(parcelGeoId(undefined)).toBe('');
        expect(parcelGeoId(null)).toBe('');
        expect(parcelGeoId('')).toBe('');
        expect(parcelGeoId('urn:farmcalendar:Parcel:123')).toBe('');
    });
});

describe('geoIdSource', () => {
    it('knows an AgStack Asset Registry ID by its prefix', () => {
        expect(geoIdSource(REGISTERED)).toBe('agstack');
        expect(geoIdSource(' AgStack:abc ')).toBe('agstack');
    });

    it("calls any other ID local: Farm Calendar's own, when the registry couldn't be reached", () => {
        expect(geoIdSource('3f1c2a9e-5b7d-5e1a-9c3b-1d2e3f4a5b6c')).toBe('local');
        expect(geoIdSource('agstack')).toBe('local');
    });

    it('has nothing to say without an ID', () => {
        expect(geoIdSource('')).toBe('none');
        expect(geoIdSource('   ')).toBe('none');
    });
});
