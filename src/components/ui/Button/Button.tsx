import type { FC } from 'react';
import {
  BUTTON_BASE_CLASSES,
  BUTTON_SIZE_CLASSES,
  BUTTON_VARIANT_CLASSES,
  BUTTON_WIDTH_CLASSES,
} from './Button.styles';
import type { ButtonProps } from './Button.types';

export const Button: FC<ButtonProps> = ({
  variant = 'purple',
  size = 'md',
  width = 'auto',
  disabled = false,
  loading = false,
  type = 'button',
  children,
  className = '',
  onClick,
  ...rest
}) => {
  const isDisabled = disabled || loading;

  const classes = [
    BUTTON_BASE_CLASSES,
    BUTTON_VARIANT_CLASSES[variant],
    BUTTON_SIZE_CLASSES[size],
    BUTTON_WIDTH_CLASSES[width],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading}
      onClick={onClick}
      className={classes}
      {...rest}
    >
      {loading && (
        <svg
          className="h-4 w-4 animate-spin shrink-0"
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
      )}
      <span>{children}</span>
    </button>
  );
};
