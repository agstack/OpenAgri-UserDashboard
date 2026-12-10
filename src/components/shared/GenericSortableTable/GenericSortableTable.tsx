import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import { visuallyHidden } from '@mui/utils';
import { useMemo, useState } from 'react';
import { EnhancedTableHeadProps, GenericSortableTableProps, HeadCell, Order } from './GenericSortableTable.types';

/** A column of buttons (edit, delete) rather than data; on phones it goes to the bottom of the card. */
const isActionsCell = <T,>(cell: HeadCell<T>) => String(cell.id) === 'actions';

const cellContent = <T,>(cell: HeadCell<T>, row: T): React.ReactNode => {
    const rendered = cell.renderCell ? cell.renderCell(row) : (row[cell.id] as React.ReactNode);
    return rendered == null || rendered === '' ? '—' : rendered;
};

/** One row as a card: the first column as its title, the others as labelled lines, buttons at the bottom. */
function RowCard<T extends { id: number | string }>({
    row,
    headCells,
    onRowClick,
}: {
    row: T;
    headCells: readonly HeadCell<T>[];
    onRowClick?: (row: T) => void;
}) {
    const [titleCell, ...rest] = headCells;
    const actions = rest.find(isActionsCell);
    const fields = rest.filter((cell) => !isActionsCell(cell) && !cell.hideOnPhone);
    return (
        <Box
            role={onRowClick ? 'button' : undefined}
            tabIndex={onRowClick ? 0 : undefined}
            onClick={() => onRowClick?.(row)}
            onKeyDown={(event) => {
                if (
                    onRowClick &&
                    (event.key === 'Enter' || event.key === ' ') &&
                    event.target === event.currentTarget
                ) {
                    event.preventDefault();
                    onRowClick(row);
                }
            }}
            sx={{
                p: 2,
                borderBottom: 1,
                borderColor: 'divider',
                cursor: onRowClick ? 'pointer' : 'default',
                '&:hover': onRowClick ? { bgcolor: 'action.hover' } : undefined,
                '&:focus-visible': { outline: 2, outlineColor: 'primary.main', outlineOffset: -2 },
            }}
        >
            <Typography sx={{ fontWeight: 600, mb: fields.length ? 0.75 : 0 }}>
                {titleCell ? cellContent(titleCell, row) : null}
            </Typography>
            <Box
                component="dl"
                sx={{
                    m: 0,
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 3fr)',
                    columnGap: 1.5,
                    rowGap: 0.5,
                }}
            >
                {fields.map((cell) => (
                    <Box key={String(cell.id)} sx={{ display: 'contents' }}>
                        <Typography component="dt" variant="body2" color="text.secondary">
                            {cell.label}
                        </Typography>
                        <Typography
                            component="dd"
                            variant="body2"
                            sx={{ m: 0, whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}
                        >
                            {cellContent(cell, row)}
                        </Typography>
                    </Box>
                ))}
            </Box>
            {actions && (
                <Stack direction="row" justifyContent="flex-end" sx={{ mt: 1 }} onClick={(e) => e.stopPropagation()}>
                    {cellContent(actions, row)}
                </Stack>
            )}
        </Box>
    );
}

function descendingComparator<T>(a: T, b: T, orderBy: keyof T) {
    if (b[orderBy] < a[orderBy]) {
        return -1;
    }
    if (b[orderBy] > a[orderBy]) {
        return 1;
    }
    return 0;
}

function getComparator<T>(order: Order, orderBy: keyof T): (a: T, b: T) => number {
    return order === 'desc'
        ? (a, b) => descendingComparator(a, b, orderBy)
        : (a, b) => -descendingComparator(a, b, orderBy);
}

function EnhancedTableHead<T>(props: EnhancedTableHeadProps<T>) {
    const { order, orderBy, onRequestSort, headCells } = props;
    const createSortHandler = (property: keyof T) => (event: React.MouseEvent<unknown>) => {
        onRequestSort(event, property);
    };

    return (
        <TableHead>
            <TableRow>
                {headCells.map((headCell) => (
                    <TableCell
                        key={headCell.id as string}
                        align={headCell.numeric ? 'right' : 'left'}
                        padding={'normal'}
                        sortDirection={orderBy === headCell.id ? order : false}
                    >
                        {headCell.disableSort ? (
                            headCell.label
                        ) : (
                            <TableSortLabel
                                active={orderBy === headCell.id}
                                direction={orderBy === headCell.id ? order : 'asc'}
                                onClick={createSortHandler(headCell.id)}
                            >
                                {headCell.label}
                                {orderBy === headCell.id ? (
                                    <Box component="span" sx={visuallyHidden}>
                                        {order === 'desc' ? 'sorted descending' : 'sorted ascending'}
                                    </Box>
                                ) : null}
                            </TableSortLabel>
                        )}
                    </TableCell>
                ))}
            </TableRow>
        </TableHead>
    );
}

function GenericSortableTable<T extends { id: number | string }>({
    data,
    headCells,
    onRowClick,
    emptyMessage = 'Nothing here yet.',
    serverPagination,
    initialOrderBy,
}: GenericSortableTableProps<T>) {
    // With server paging the table shows the page it is given; sorting one page would mislead.
    const effectiveHeadCells = useMemo(
        () => (serverPagination ? headCells.map((cell) => ({ ...cell, disableSort: true })) : headCells),
        [headCells, serverPagination],
    );
    const [order, setOrder] = useState<Order>('asc');
    const [orderBy, setOrderBy] = useState<keyof T | null>(serverPagination ? null : (initialOrderBy ?? null));
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const theme = useTheme();
    const isPhone = useMediaQuery(theme.breakpoints.down('sm'));

    const handleRequestSort = (_: React.MouseEvent<unknown>, property: keyof T) => {
        const isAsc = orderBy === property && order === 'asc';
        setOrder(isAsc ? 'desc' : 'asc');
        setOrderBy(property);
    };

    const handleChangePage = (_: unknown, newPage: number) => {
        setPage(newPage);
    };

    const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
        setRowsPerPage(parseInt(event.target.value, 10));
        setPage(0);
    };

    const emptyRows = serverPagination ? 0 : page > 0 ? Math.max(0, (1 + page) * rowsPerPage - data.length) : 0;

    const visibleRows = useMemo(() => {
        if (serverPagination) return [...data];
        const sortableData = orderBy ? [...data].sort(getComparator(order, orderBy)) : [...data];

        return sortableData.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
    }, [data, order, orderBy, page, rowsPerPage, serverPagination]);

    return (
        <Box sx={{ width: '100%' }}>
            <Paper sx={{ width: '100%', mb: 2 }}>
                {isPhone ? (
                    <Box>
                        {visibleRows.map((row) => (
                            <RowCard key={row.id} row={row} headCells={headCells} onRowClick={onRowClick} />
                        ))}
                        {data.length === 0 && (
                            <Typography sx={{ p: 3, textAlign: 'center' }} color="text.secondary">
                                {emptyMessage}
                            </Typography>
                        )}
                    </Box>
                ) : (
                    <TableContainer sx={{ maxHeight: 500, overflowX: { xs: 'scroll', md: 'auto' } }}>
                        <Table stickyHeader sx={{ minWidth: 750 }} size={'medium'}>
                            <EnhancedTableHead
                                order={order}
                                orderBy={orderBy}
                                onRequestSort={handleRequestSort}
                                headCells={effectiveHeadCells}
                            />
                            <TableBody>
                                {visibleRows.map((row, index) => {
                                    const labelId = `generic-table-row-${index}`;
                                    return (
                                        <TableRow
                                            hover={Boolean(onRowClick)}
                                            // Clickable rows can be reached and opened with the keyboard too.
                                            tabIndex={onRowClick ? 0 : -1}
                                            key={row.id}
                                            sx={{ cursor: onRowClick ? 'pointer' : 'default' }}
                                            onClick={() => onRowClick && onRowClick(row)}
                                            onKeyDown={(event) => {
                                                if (
                                                    onRowClick &&
                                                    (event.key === 'Enter' || event.key === ' ') &&
                                                    event.target === event.currentTarget
                                                ) {
                                                    event.preventDefault();
                                                    onRowClick(row);
                                                }
                                            }}
                                        >
                                            {headCells.map((cell, cellIndex) => {
                                                const cellValue = cellContent(cell, row);
                                                if (cellIndex === 0) {
                                                    return (
                                                        <TableCell
                                                            key={cell.id as string}
                                                            component="th"
                                                            id={labelId}
                                                            scope="row"
                                                            padding={'normal'}
                                                        >
                                                            {cellValue}
                                                        </TableCell>
                                                    );
                                                }
                                                return (
                                                    <TableCell
                                                        key={cell.id as string}
                                                        sx={{ whiteSpace: 'pre-line' }}
                                                        align={cell.numeric ? 'right' : 'left'}
                                                    >
                                                        {cellValue}
                                                    </TableCell>
                                                );
                                            })}
                                        </TableRow>
                                    );
                                })}
                                {data.length === 0 && (
                                    <TableRow>
                                        <TableCell
                                            colSpan={headCells.length}
                                            sx={{ py: 4, textAlign: 'center', color: 'text.secondary' }}
                                        >
                                            {emptyMessage}
                                        </TableCell>
                                    </TableRow>
                                )}
                                {emptyRows > 0 && (
                                    <TableRow style={{ height: 53 * emptyRows }}>
                                        <TableCell colSpan={headCells.length} />
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                )}
                <TablePagination
                    rowsPerPageOptions={[10, 25, 50]}
                    labelRowsPerPage={isPhone ? 'Rows' : 'Rows per page:'}
                    component="div"
                    count={serverPagination ? serverPagination.count : data.length}
                    rowsPerPage={serverPagination ? serverPagination.rowsPerPage : rowsPerPage}
                    page={serverPagination ? serverPagination.page : page}
                    onPageChange={
                        serverPagination ? (_, newPage) => serverPagination.onPageChange(newPage) : handleChangePage
                    }
                    onRowsPerPageChange={
                        serverPagination
                            ? (event) => serverPagination.onRowsPerPageChange(parseInt(event.target.value, 10))
                            : handleChangeRowsPerPage
                    }
                />
            </Paper>
        </Box>
    );
}

export default GenericSortableTable;
