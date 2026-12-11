import { FarmParcelModel } from '@models/FarmParcel';
import { createContext, useContext } from 'react';

export type ServiceActions = 'add' | 'delete' | 'edit' | 'view';
export interface Session {
    user: {
        token?: string;
        refresh_token?: string;
    };
    farm_parcel?: FarmParcelModel;
    /** From /api/me, for the account menu. Older GateKeeper versions may not send it. */
    profile?: {
        username?: string;
        first_name?: string;
        last_name?: string;
        is_read_only?: boolean;
        /** Platform admins see why a service fails (the cause and the fix) in the notices. */
        is_platform_admin?: boolean;
    };
    services?: {
        code: string;
        actions: ServiceActions[];
    }[];
    /** From /api/me: what a platform admin saved under Settings, Installation (older GateKeepers don't send it). */
    installation?: {
        /** A Mapbox public token: it takes precedence over the dashboard's own VITE_MAPBOX_TOKEN. */
        mapbox_token?: string | null;
    };
}

interface SessionContextType {
    session: Session | null;
    setSession: React.Dispatch<React.SetStateAction<Session | null>>;
}

const SessionContext = createContext<SessionContextType>({
    session: null,
    setSession: () => {},
});

export default SessionContext;

export const useSession = () => useContext(SessionContext);
