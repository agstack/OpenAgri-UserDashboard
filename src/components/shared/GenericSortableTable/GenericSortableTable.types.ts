export type Order = 'asc' | 'desc';

export interface HeadCell<T> {
    id: keyof T;
    label: string;
    numeric: boolean;
    disableSort?: boolean;
    renderCell?: (row: T) => React.ReactNode;
    /** Left out of the phone card (e.g. technical details that only fit a wide table). */
    hideOnPhone?: boolean;
}

export interface EnhancedTableHeadProps<T> {
    onRequestSort: (event: React.MouseEvent<unknown>, property: keyof T) => void;
    order: Order;
    orderBy: keyof T | null;
    headCells: readonly HeadCell<T>[];
}

export interface GenericSortableTableProps<T> {
    data: readonly T[];
    headCells: readonly HeadCell<T>[];
    onRowClick?: (row: T) => void;
    /** Shown when there are no rows, e.g. "No crops yet. Add your first crop above." */
    emptyMessage?: string;
    /** The column the rows are sorted by (A to Z) until someone clicks a heading; unsorted when left out. */
    initialOrderBy?: keyof T;
    /** Rows come one page at a time from the server; the table only shows them and pages. */
    serverPagination?: {
        count: number;
        /** Zero-based page index. */
        page: number;
        rowsPerPage: number;
        onPageChange: (page: number) => void;
        onRowsPerPageChange: (rowsPerPage: number) => void;
    };
}
