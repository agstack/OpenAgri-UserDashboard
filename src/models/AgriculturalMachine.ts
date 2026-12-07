export interface AgriculturalMachine {
    '@id': string;
    '@type': string;
    name: string;
    description: string;
    hasAgriParcel: {
        '@id': string;
        '@type': string;
    };
    purchase_date: string | null;
    manufacturer: string;
    model: string;
    seria_number: string;
    /** From Farm Calendar versions with machine types; "unspecified" for machines saved before. */
    machine_type?: string;
    status: number;
    invalidatedAtTime: string;
    dateCreated: string;
    dateModified: string;
}
