import type { ButtonSize, ButtonVariant, ButtonWidth } from './Button.types';

export const BUTTON_BASE_CLASSES =
  'inline-flex items-center justify-center gap-2 font-medium rounded-[8px] transition-all duration-150 ease-in-out cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6c5ce7] focus-visible:ring-offset-2 disabled:opacity-55 disabled:cursor-not-allowed';

export const BUTTON_VARIANT_CLASSES: Record<ButtonVariant, string> = {
  purple:
    'bg-[#6c5ce7] text-[#ffffff] hover:bg-[#5b4bc9] active:bg-[#4e3eb8]',
  darkBlue:
    'bg-[#1d3157] text-[#ffffff] hover:bg-[#162645] active:bg-[#101c33]',
  green:
    'bg-[#18a77a] text-[#ffffff] hover:bg-[#149069] active:bg-[#107a58]',
  red:
    'bg-[#d65b65] text-[#ffffff] hover:bg-[#c24a54] active:bg-[#ad3d47]',
  tealOutline:
    'bg-[#ffffff] text-[#168c8c] border border-[#168c8c] hover:bg-[#f0fafa] active:bg-[#e1f5f5]',
  purpleText:
    'bg-[#ffffff] text-[#6c5ce7] hover:bg-[#f4f2ff] active:bg-[#e8e4fe]',
  neutral:
    'bg-[#f4f5f8] text-[#1d3157] hover:bg-[#eceef3] active:bg-[#e2e5ed]',
};

export const BUTTON_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs leading-4',
  md: 'px-4 py-2.5 text-sm leading-5',
  lg: 'px-6 py-3 text-base leading-6',
};

export const BUTTON_WIDTH_CLASSES: Record<ButtonWidth, string> = {
  auto: 'w-auto',
  full: 'w-full',
};
