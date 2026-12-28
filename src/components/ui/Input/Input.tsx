import { useId, useState, type FC } from 'react';
import {
  INPUT_CONTAINER_BASE_CLASSES,
  INPUT_CONTAINER_STATE_CLASSES,
  INPUT_ERROR_TEXT_CLASSES,
  INPUT_FIELD_CLASSES,
  INPUT_ICON_CLASSES,
  INPUT_LABEL_CLASSES,
  INPUT_WRAPPER_BASE_CLASSES,
} from './Input.styles';
import type { InputProps } from './Input.types';

export const Input: FC<InputProps> = ({
  label,
  placeholder,
  type = 'text',
  value,
  onChange,
  disabled = false,
  readOnly = false,
  error = false,
  errorMessage,
  required = false,
  fullWidth = false,
  leadingIcon,
  trailingIcon,
  id,
  className = '',
  ...rest
}) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const hasError = Boolean(error || errorMessage);
  const [showPassword, setShowPassword] = useState(false);
  const isPasswordField = type === 'password' && !trailingIcon;
  const resolvedType = isPasswordField && showPassword ? 'text' : type;

  const stateClasses = disabled
    ? INPUT_CONTAINER_STATE_CLASSES.disabled
    : hasError
      ? INPUT_CONTAINER_STATE_CLASSES.error
      : readOnly
        ? INPUT_CONTAINER_STATE_CLASSES.readOnly
        : INPUT_CONTAINER_STATE_CLASSES.default;

  return (
    <div
      className={`${INPUT_WRAPPER_BASE_CLASSES} ${fullWidth ? 'w-full' : 'w-auto'} ${className}`}
    >
      {label && (
        <label htmlFor={inputId} className={INPUT_LABEL_CLASSES}>
          {label}
          {required && (
            <span className="ml-1 text-[#d65b65]" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <div className={`${INPUT_CONTAINER_BASE_CLASSES} ${stateClasses}`}>
        {leadingIcon && (
          <span className={INPUT_ICON_CLASSES} aria-hidden="true">
            {leadingIcon}
          </span>
        )}

        <input
          id={inputId}
          type={resolvedType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          required={required}
          aria-invalid={hasError}
          aria-describedby={errorMessage ? errorId : undefined}
          className={INPUT_FIELD_CLASSES}
          {...rest}
        />

        {isPasswordField && (
          <button
            type="button"
            disabled={disabled}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((prev) => !prev)}
            className="shrink-0 text-[#6e7787] hover:text-[#1d3157] flex items-center cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          >
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="M2 12Q12 -3 22 12Q12 27 2 12Z" />
              <circle cx="12" cy="12" r="3" />
              {showPassword && <path d="M3 3L21 21" />}
            </svg>
          </button>
        )}

        {trailingIcon && (
          <span className={INPUT_ICON_CLASSES} aria-hidden="true">
            {trailingIcon}
          </span>
        )}
      </div>

      {errorMessage && (
        <p id={errorId} role="alert" className={INPUT_ERROR_TEXT_CLASSES}>
          {errorMessage}
        </p>
      )}
    </div>
  );
};
