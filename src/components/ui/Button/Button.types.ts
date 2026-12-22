import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant =
  | 'purple'
  | 'darkBlue'
  | 'green'
  | 'red'
  | 'tealOutline'
  | 'purpleText'
  | 'neutral';

export type ButtonSize = 'sm' | 'md' | 'lg';

export type ButtonWidth = 'auto' | 'full';

export interface ButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  width?: ButtonWidth;
  loading?: boolean;
  type?: 'button' | 'submit' | 'reset';
  children: ReactNode;
}
