import type { KeyboardEvent, ReactNode } from 'react';
import {
  TABLE_ALIGN_CLASSES,
  TABLE_BASE_CLASSES,
  TABLE_CELL_CLASSES,
  TABLE_CONTAINER_CLASSES,
  TABLE_EMPTY_CLASSES,
  TABLE_HEAD_CLASSES,
  TABLE_HEADER_CELL_CLASSES,
  TABLE_ROW_BASE_CLASSES,
} from './Table.styles';
import type { TableColumn, TableProps } from './Table.types';

const getDefaultCellValue = <T,>(row: T, columnKey: string): ReactNode => {
  if (row && typeof row === 'object' && columnKey in row) {
    const value = (row as Record<string, unknown>)[columnKey];
    if (value === null || value === undefined) return '—';
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      return String(value);
    }
  }
  return '—';
};

export function Table<T>({
  columns,
  data,
  rowKey,
  loading = false,
  emptyMessage = 'No records found.',
  onRowClick,
  className = '',
}: TableProps<T>) {
  const resolveRowKey = (row: T, index: number): string | number => {
    if (rowKey) return rowKey(row, index);
    if (row && typeof row === 'object' && 'id' in row) {
      const idValue = (row as { id?: unknown }).id;
      if (typeof idValue === 'string' || typeof idValue === 'number') {
        return idValue;
      }
    }
    return index;
  };

  const handleRowKeyDown = (
    event: KeyboardEvent<HTMLTableRowElement>,
    row: T,
    index: number,
  ) => {
    if (!onRowClick) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onRowClick(row, index);
    }
  };

  return (
    <div className={`${TABLE_CONTAINER_CLASSES} ${className}`}>
      <table className={TABLE_BASE_CLASSES}>
        <thead className={TABLE_HEAD_CLASSES}>
          <tr>
            {columns.map((column: TableColumn<T>) => (
              <th
                key={column.key}
                scope="col"
                style={column.width ? { width: column.width } : undefined}
                className={`${TABLE_HEADER_CELL_CLASSES} ${TABLE_ALIGN_CLASSES[column.align ?? 'left']}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {loading ? (
            <tr>
              <td colSpan={columns.length} className={TABLE_EMPTY_CLASSES}>
                <div className="inline-flex items-center gap-2 text-[#6c5ce7] font-medium">
                  <svg
                    className="h-4 w-4 animate-spin"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                    />
                  </svg>
                  <span>Loading data...</span>
                </div>
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className={TABLE_EMPTY_CLASSES}>
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, rowIndex) => (
              <tr
                key={resolveRowKey(row, rowIndex)}
                onClick={onRowClick ? () => onRowClick(row, rowIndex) : undefined}
                onKeyDown={
                  onRowClick
                    ? (event) => handleRowKeyDown(event, row, rowIndex)
                    : undefined
                }
                tabIndex={onRowClick ? 0 : undefined}
                className={`${TABLE_ROW_BASE_CLASSES} ${onRowClick ? 'cursor-pointer focus:outline-none focus-visible:bg-[#f4f2ff]' : ''}`}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    style={column.width ? { width: column.width } : undefined}
                    className={`${TABLE_CELL_CLASSES} ${TABLE_ALIGN_CLASSES[column.align ?? 'left']}`}
                  >
                    {column.render
                      ? column.render(row, rowIndex)
                      : getDefaultCellValue(row, column.key)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
