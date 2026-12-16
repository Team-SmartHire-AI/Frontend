export const DROPDOWN_WRAPPER_CLASSES = 'flex flex-col gap-1.5 relative';

export const DROPDOWN_LABEL_CLASSES =
  'text-sm font-medium text-[#1d3157] select-none';

export const DROPDOWN_TRIGGER_BASE_CLASSES =
  'flex items-center justify-between gap-2 w-full rounded-[8px] px-3.5 py-2.5 text-sm text-left border-0 transition-all duration-150 ease-in-out focus:outline-none';

export const DROPDOWN_TRIGGER_STATE_CLASSES = {
  default:
    'bg-[#f4f5f8] text-[#1d3157] hover:bg-[#eceef3] focus-visible:ring-2 focus-visible:ring-[#6c5ce7] cursor-pointer',
  open: 'bg-[#ffffff] text-[#1d3157] ring-2 ring-[#6c5ce7] cursor-pointer',
  error:
    'bg-[#fdf2f3] text-[#1d3157] focus-visible:ring-2 focus-visible:ring-[#d65b65] cursor-pointer',
  disabled: 'bg-[#f0f1f4] text-[#8c95a6] opacity-60 cursor-not-allowed',
} as const;

export const DROPDOWN_MENU_CLASSES =
  'fixed z-50 rounded-[8px] bg-[#ffffff] shadow-lg ring-1 ring-black/5 py-1.5 overflow-hidden';

export const DROPDOWN_SEARCH_INPUT_CLASSES =
  'w-full rounded-[8px] bg-[#f4f5f8] px-3 py-2 text-sm text-[#1d3157] placeholder:text-[#8c95a6] border-0 outline-none focus:bg-[#ffffff] focus:ring-2 focus:ring-[#6c5ce7] transition-all duration-150';

export const DROPDOWN_OPTION_BASE_CLASSES =
  'flex items-center justify-between gap-2 px-3.5 py-2 text-sm transition-colors duration-100 select-none';

export const DROPDOWN_OPTION_STATE_CLASSES = {
  default: 'text-[#1d3157] hover:bg-[#f4f5f8] cursor-pointer',
  highlighted: 'bg-[#f4f2ff] text-[#6c5ce7] cursor-pointer',
  selected: 'bg-[#f4f2ff] text-[#6c5ce7] font-medium cursor-pointer',
  disabled: 'text-[#a0a8b8] opacity-55 cursor-not-allowed',
} as const;

export const DROPDOWN_ERROR_TEXT_CLASSES = 'text-xs font-medium text-[#d65b65]';
