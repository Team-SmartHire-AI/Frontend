import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FC,
  type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import {
  DROPDOWN_ERROR_TEXT_CLASSES,
  DROPDOWN_LABEL_CLASSES,
  DROPDOWN_MENU_CLASSES,
  DROPDOWN_OPTION_BASE_CLASSES,
  DROPDOWN_OPTION_STATE_CLASSES,
  DROPDOWN_SEARCH_INPUT_CLASSES,
  DROPDOWN_TRIGGER_BASE_CLASSES,
  DROPDOWN_TRIGGER_STATE_CLASSES,
  DROPDOWN_WRAPPER_CLASSES,
} from './Dropdown.styles';
import type { DropdownOption, DropdownProps } from './Dropdown.types';

interface MenuPosition {
  top: number;
  left: number;
  width: number;
}

export const Dropdown: FC<DropdownProps> = ({
  options,
  value,
  onChange,
  label,
  placeholder = 'Select an option',
  disabled = false,
  searchable = false,
  fullWidth = false,
  error = false,
  errorMessage,
  loading = false,
  required = false,
  className = '',
  id,
}) => {
  const generatedId = useId();
  const triggerId = id ?? generatedId;
  const listboxId = `${triggerId}-listbox`;
  const errorId = `${triggerId}-error`;

  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [menuPosition, setMenuPosition] = useState<MenuPosition>({
    top: 0,
    left: 0,
    width: 0,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isDisabled = disabled || loading;
  const hasError = Boolean(error || errorMessage);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    if (!searchable || !searchQuery.trim()) return options;
    const q = searchQuery.toLowerCase();
    return options.filter((opt) => opt.label.toLowerCase().includes(q));
  }, [options, searchable, searchQuery]);

  const updateMenuPosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    setMenuPosition({
      top: rect.bottom + 6,
      left: rect.left,
      width: rect.width,
    });
  }, []);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
    setSearchQuery('');
    setHighlightedIndex(-1);
  }, []);

  const openMenu = useCallback(() => {
    if (isDisabled) return;
    updateMenuPosition();
    setIsOpen(true);
    const currentIndex = options.findIndex(
      (opt) => opt.value === value && !opt.disabled,
    );
    setHighlightedIndex(currentIndex >= 0 ? currentIndex : 0);
  }, [isDisabled, options, updateMenuPosition, value]);

  const handleSelect = useCallback(
    (option: DropdownOption) => {
      if (option.disabled) return;
      onChange(option.value);
      closeMenu();
      triggerRef.current?.focus();
    },
    [closeMenu, onChange],
  );

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      closeMenu();
    };

    const handleReposition = () => updateMenuPosition();

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [closeMenu, isOpen, updateMenuPosition]);

  useEffect(() => {
    if (isOpen && searchable) {
      searchInputRef.current?.focus();
    }
  }, [isOpen, searchable]);

  const moveHighlight = (direction: 1 | -1) => {
    if (filteredOptions.length === 0) return;
    let nextIndex = highlightedIndex;
    for (let i = 0; i < filteredOptions.length; i++) {
      nextIndex =
        (nextIndex + direction + filteredOptions.length) %
        filteredOptions.length;
      if (!filteredOptions[nextIndex]?.disabled) {
        setHighlightedIndex(nextIndex);
        break;
      }
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (isDisabled) return;

    switch (event.key) {
      case 'Enter':
      case ' ': {
        if (event.key === ' ' && searchable && document.activeElement === searchInputRef.current) {
          return;
        }
        event.preventDefault();
        if (!isOpen) {
          openMenu();
        } else if (highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
          handleSelect(filteredOptions[highlightedIndex]);
        }
        break;
      }
      case 'ArrowDown': {
        event.preventDefault();
        if (!isOpen) {
          openMenu();
        } else {
          moveHighlight(1);
        }
        break;
      }
      case 'ArrowUp': {
        event.preventDefault();
        if (!isOpen) {
          openMenu();
        } else {
          moveHighlight(-1);
        }
        break;
      }
      case 'Escape': {
        if (isOpen) {
          event.preventDefault();
          closeMenu();
          triggerRef.current?.focus();
        }
        break;
      }
      case 'Tab': {
        if (isOpen) closeMenu();
        break;
      }
    }
  };

  const triggerStateClass = isDisabled
    ? DROPDOWN_TRIGGER_STATE_CLASSES.disabled
    : isOpen
      ? DROPDOWN_TRIGGER_STATE_CLASSES.open
      : hasError
        ? DROPDOWN_TRIGGER_STATE_CLASSES.error
        : DROPDOWN_TRIGGER_STATE_CLASSES.default;

  return (
    <div
      className={`${DROPDOWN_WRAPPER_CLASSES} ${fullWidth ? 'w-full' : 'w-64'} ${className}`}
    >
      {label && (
        <label htmlFor={triggerId} className={DROPDOWN_LABEL_CLASSES}>
          {label}
          {required && (
            <span className="ml-1 text-[#d65b65]" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-invalid={hasError}
        aria-describedby={errorMessage ? errorId : undefined}
        disabled={isDisabled}
        onClick={() => (isOpen ? closeMenu() : openMenu())}
        onKeyDown={handleKeyDown}
        className={`${DROPDOWN_TRIGGER_BASE_CLASSES} ${triggerStateClass}`}
      >
        <span
          className={`truncate ${selectedOption ? 'text-[#1d3157]' : 'text-[#8c95a6]'}`}
        >
          {loading ? 'Loading...' : (selectedOption?.label ?? placeholder)}
        </span>

        <span className="shrink-0 text-[#6e7787] flex items-center" aria-hidden="true">
          {loading ? (
            <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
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
          ) : (
            <svg
              className={`h-4 w-4 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                clipRule="evenodd"
              />
            </svg>
          )}
        </span>
      </button>

      {errorMessage && (
        <p id={errorId} role="alert" className={DROPDOWN_ERROR_TEXT_CLASSES}>
          {errorMessage}
        </p>
      )}

      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            className={DROPDOWN_MENU_CLASSES}
            style={{
              top: menuPosition.top,
              left: menuPosition.left,
              width: menuPosition.width,
            }}
            onKeyDown={handleKeyDown}
          >
            {searchable && (
              <div className="px-2 pb-1.5 pt-0.5">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setHighlightedIndex(0);
                  }}
                  placeholder="Search..."
                  aria-label="Search options"
                  className={DROPDOWN_SEARCH_INPUT_CLASSES}
                />
              </div>
            )}

            <ul
              id={listboxId}
              role="listbox"
              aria-labelledby={triggerId}
              className="max-h-60 overflow-y-auto"
            >
              {filteredOptions.length === 0 ? (
                <li className="px-3.5 py-2.5 text-sm text-[#8c95a6] text-center">
                  No options found
                </li>
              ) : (
                filteredOptions.map((option, index) => {
                  const isSelected = option.value === value;
                  const isHighlighted = index === highlightedIndex;

                  const optionStateClass = option.disabled
                    ? DROPDOWN_OPTION_STATE_CLASSES.disabled
                    : isSelected
                      ? DROPDOWN_OPTION_STATE_CLASSES.selected
                      : isHighlighted
                        ? DROPDOWN_OPTION_STATE_CLASSES.highlighted
                        : DROPDOWN_OPTION_STATE_CLASSES.default;

                  return (
                    <li
                      key={option.value}
                      role="option"
                      aria-selected={isSelected}
                      aria-disabled={option.disabled}
                      onMouseEnter={() =>
                        !option.disabled && setHighlightedIndex(index)
                      }
                      onClick={() => handleSelect(option)}
                      className={`${DROPDOWN_OPTION_BASE_CLASSES} ${optionStateClass}`}
                    >
                      <span className="truncate">{option.label}</span>
                      {isSelected && (
                        <svg
                          className="h-4 w-4 shrink-0 text-[#6c5ce7]"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </li>
                  );
                })
              )}
            </ul>
          </div>,
          document.body,
        )}
    </div>
  );
};
