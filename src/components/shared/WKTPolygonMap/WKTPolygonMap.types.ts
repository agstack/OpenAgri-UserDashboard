export interface WKTPolygonMapProps {
    value: string;
    onChange: (wkt: string) => void;
    readOnly?: boolean;
    center?: { lat: number | null; long: number | null };
    height?: number;
    /** What is wrong with the boundary, found by the form (e.g. a longitude beyond 180); shown under the WKT box. */
    error?: string;
}
