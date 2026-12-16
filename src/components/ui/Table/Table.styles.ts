import type { TableColumnAlignment } from './Table.types';

export const TABLE_CONTAINER_CLASSES =
  'w-full overflow-x-auto rounded-[8px] bg-[#ffffff] border border-[#e5e8ef]';

export const TABLE_BASE_CLASSES = 'w-full border-collapse text-left';

export const TABLE_HEAD_CLASSES = 'bg-[#f4f5f8] border-b border-[#e5e8ef]';

export const TABLE_HEADER_CELL_CLASSES =
  'px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#1d3157] whitespace-nowrap';

export const TABLE_ROW_BASE_CLASSES =
  'border-b border-[#eef0f5] last:border-b-0 transition-colors duration-150 hover:bg-[#f8f7ff]';

export const TABLE_CELL_CLASSES =
  'px-4 py-3.5 text-sm text-[#1d3157] align-middle';

export const TABLE_ALIGN_CLASSES: Record<TableColumnAlignment, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

export const TABLE_EMPTY_CLASSES =
  'px-4 py-10 text-center text-sm text-[#6e7787]';
