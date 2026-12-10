import { useState } from 'react';
import { useSession } from '@contexts/SessionContext';

export type ParcelScope = 'parcel' | 'all';

/** The parcel chosen in the header, and whether the list shows only its items (the default) or all. */
const useParcelScope = () => {
    const { session } = useSession();
    const parcel = session?.farm_parcel;
    const parcelId = parcel?.['@id']?.split(':').pop() ?? '';
    const [scope, setScope] = useState<ParcelScope>('parcel');
    return {
        scope: parcelId ? scope : ('all' as ParcelScope),
        setScope,
        parcelId,
        parcelName: parcel?.identifier ?? '',
        /** The parcel to filter by, or '' for all. */
        filterParcelId: parcelId && scope === 'parcel' ? parcelId : '',
    };
};

export default useParcelScope;
