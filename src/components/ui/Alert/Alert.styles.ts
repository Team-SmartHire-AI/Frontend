import type { AlertType } from './Alert.types';

export const ALERT_BASE_CLASSES =
  'flex items-start gap-3 rounded-[8px] px-4 py-3.5 transition-all duration-150 ease-in-out border';

export const ALERT_VARIANT_CLASSES: Record<AlertType, string> = {
  success: 'bg-[#ecf9f4] border-[#18a77a]/35 text-[#1d3157]',
  error: 'bg-[#fdf2f3] border-[#d65b65]/35 text-[#1d3157]',
  warning: 'bg-[#fff9eb] border-[#d97706]/35 text-[#1d3157]',
  info: 'bg-[#f4f2ff] border-[#6c5ce7]/35 text-[#1d3157]',
};

export const ALERT_ICON_COLOR_CLASSES: Record<AlertType, string> = {
  success: 'text-[#18a77a]',
  error: 'text-[#d65b65]',
  warning: 'text-[#d97706]',
  info: 'text-[#6c5ce7]',
};

export const ALERT_CLOSE_BUTTON_CLASSES =
  'ml-auto shrink-0 rounded-[8px] p-1 text-[#6e7787] hover:bg-black/5 hover:text-[#1d3157] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6c5ce7] cursor-pointer';
