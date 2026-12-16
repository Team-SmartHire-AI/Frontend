import type { ReactNode } from 'react';

export type TableColumnAlignment = 'left' | 'center' | 'right';

export interface TableColumn<T> {
  key: string;
  header: ReactNode;
  render?: (row: T, rowIndex: number) => ReactNode;
  align?: TableColumnAlignment;
  width?: string;
}

export interface TableProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  rowKey?: (row: T, rowIndex: number) => string | number;
  loading?: boolean;
  emptyMessage?: string;
  onRowClick?: (row: T, rowIndex: number) => void;
  className?: string;
}
