export const INPUT_WRAPPER_BASE_CLASSES = 'flex flex-col gap-1.5';

export const INPUT_LABEL_CLASSES =
  'text-sm font-medium text-[#1d3157] select-none';

export const INPUT_CONTAINER_BASE_CLASSES =
  'flex items-center gap-2.5 rounded-[8px] px-3.5 py-2.5 transition-all duration-150 ease-in-out border-0';

export const INPUT_CONTAINER_STATE_CLASSES = {
  default:
    'bg-[#f4f5f8] hover:bg-[#eceef3] focus-within:bg-[#ffffff] focus-within:ring-2 focus-within:ring-[#6c5ce7]',
  error:
    'bg-[#fdf2f3] focus-within:bg-[#ffffff] focus-within:ring-2 focus-within:ring-[#d65b65]',
  disabled: 'bg-[#f0f1f4] opacity-60 cursor-not-allowed',
  readOnly: 'bg-[#f4f5f8] cursor-default',
} as const;

export const INPUT_FIELD_CLASSES =
  'w-full bg-transparent text-sm text-[#1d3157] placeholder:text-[#8c95a6] border-0 outline-none focus:outline-none disabled:cursor-not-allowed read-only:cursor-default';

export const INPUT_ICON_CLASSES = 'shrink-0 text-[#6e7787] flex items-center';

export const INPUT_ERROR_TEXT_CLASSES = 'text-xs font-medium text-[#d65b65]';
