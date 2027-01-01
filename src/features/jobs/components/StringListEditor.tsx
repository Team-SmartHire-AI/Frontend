import { useId, useState, type KeyboardEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '../../../components/ui';

interface StringListEditorProps {
  label: string;
  helperText?: string;
  placeholder: string;
  items: string[];
  disabled?: boolean;
  required?: boolean;
  errorMessage?: string;
  onChange: (nextItems: string[]) => void;
  onClearError?: () => void;
}

export const StringListEditor = ({
  label,
  helperText,
  placeholder,
  items,
  disabled = false,
  required = false,
  errorMessage,
  onChange,
  onClearError,
}: StringListEditorProps) => {
  const inputId = useId();
  const errorId = useId();
  const [draft, setDraft] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const displayedError = localError ?? errorMessage;

  const handleAdd = () => {
    if (disabled) return;
    const trimmed = draft.trim();
    if (!trimmed) {
      setLocalError('Entry cannot be blank.');
      return;
    }

    onChange([...items, trimmed]);
    setDraft('');
    setLocalError(null);
    onClearError?.();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleAdd();
    }
  };

  const handleItemChange = (index: number, value: string) => {
    if (disabled) return;
    onChange(items.map((item, idx) => (idx === index ? value : item)));
    onClearError?.();
  };

  const handleRemove = (index: number) => {
    if (disabled) return;
    onChange(items.filter((_, idx) => idx !== index));
    onClearError?.();
  };

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={inputId} className="text-sm font-medium text-[#1d3157]">
          {label}
          {required && <span className="ml-0.5 text-[#d64558]">*</span>}
        </label>
        <span className="text-xs text-[#64748b]">
          {items.length} {items.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {helperText && <p className="text-xs text-[#64748b]">{helperText}</p>}

      <div className="flex gap-2">
        <input
          id={inputId}
          type="text"
          value={draft}
          disabled={disabled}
          onChange={(event) => {
            setDraft(event.target.value);
            if (localError) setLocalError(null);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-invalid={Boolean(displayedError)}
          aria-describedby={displayedError ? errorId : undefined}
          className={`flex-1 rounded-lg border bg-[#f5f6fb] px-3 py-2 text-sm text-[#101b35] placeholder:text-[#94a3b8] focus:bg-[#ffffff] focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
            displayedError
              ? 'border-[#d64558] focus:ring-[#d64558]/20'
              : 'border-[#dce1eb] focus:border-[#5b4bd6] focus:ring-[#5b4bd6]/20'
          }`}
        />
        <Button
          type="button"
          variant="tealOutline"
          size="sm"
          disabled={disabled}
          onClick={handleAdd}
          aria-label={`Add ${label}`}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add
        </Button>
      </div>

      {displayedError && (
        <p id={errorId} role="alert" className="text-xs font-medium text-[#d64558]">
          {displayedError}
        </p>
      )}

      {items.length > 0 && (
        <ul className="space-y-2 pt-1" aria-label={`${label} list`}>
          {items.map((item, index) => (
            <li key={index} className="flex items-center gap-2">
              <input
                type="text"
                value={item}
                disabled={disabled}
                aria-label={`${label} item ${index + 1}`}
                onChange={(event) => handleItemChange(index, event.target.value)}
                className="flex-1 rounded-lg border border-[#dce1eb] bg-[#ffffff] px-3 py-2 text-sm text-[#101b35] focus:border-[#5b4bd6] focus:outline-none focus:ring-2 focus:ring-[#5b4bd6]/20 disabled:cursor-not-allowed disabled:bg-[#f8fafc] disabled:opacity-70"
              />
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  aria-label={`Remove ${label} item ${index + 1}`}
                  className="cursor-pointer rounded-lg border border-[#dce1eb] p-2 text-[#64748b] transition-colors hover:border-[#fecdd3] hover:bg-[#fff1f2] hover:text-[#d64558] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5b4bd6]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
