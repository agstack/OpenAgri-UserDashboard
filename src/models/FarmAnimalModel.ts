export interface FarmAnimalModel {
    '@type': 'Animal';
    '@id': string;
    nationalID: string;
    name: string;
    description: string;
    hasAgriParcel: {
        '@type': 'Parcel';
        '@id': string;
    };
    sex: number;
    isCastrated: boolean;
    species: string;
    breed: string;
    birthdate: string;
    isMemberOfAnimalGroup: {
        '@id': string;
        '@type': 'AnimalGroup';
        hasName: string;
    };
    /** When the animal came to and left the farm (YYYY-MM-DD) and from whom; Farm Calendar versions from December 2026. */
    entryDate?: string | null;
    leavingDate?: string | null;
    previousOwner?: string | null;
    status: number;
    invalidatedAtTime: string | null;
    dateCreated: string;
    dateModified: string;
}
