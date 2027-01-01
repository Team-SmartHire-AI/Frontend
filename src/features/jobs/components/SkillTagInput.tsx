import { useId, useState, type KeyboardEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '../../../components/ui';
import type { JobSkillGroup } from '../types/job.types';
import { normalizeSkill, validateSkillAddition } from '../utils/jobValidation';

interface SkillTagInputProps {
  label: string;
  helperText?: string;
  group: JobSkillGroup;
  skills: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  disabled?: boolean;
  required?: boolean;
  errorMessage?: string;
  onChange: (nextSkills: string[]) => void;
  onClearError?: () => void;
}

export const SkillTagInput = ({
  label,
  helperText,
  group,
  skills,
  requiredSkills,
  preferredSkills,
  disabled = false,
  required = false,
  errorMessage,
  onChange,
  onClearError,
}: SkillTagInputProps) => {
  const inputId = useId();
  const errorId = useId();
  const [draft, setDraft] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const displayedError = localError ?? errorMessage;

  const handleAdd = () => {
    if (disabled) return;
    const validationError = validateSkillAddition(
      draft,
      group,
      requiredSkills,
      preferredSkills,
    );
    if (validationError) {
      setLocalError(validationError);
      return;
    }

    onChange([...skills, normalizeSkill(draft)]);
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

  const handleRemove = (index: number) => {
    if (disabled) return;
    onChange(skills.filter((_, idx) => idx !== index));
    setLocalError(null);
    onClearError?.();
  };

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-[#1d3157]"
        >
          {label}
          {required && <span className="ml-0.5 text-[#d64558]">*</span>}
        </label>
        <span className="text-xs text-[#64748b]">
          {skills.length} {skills.length === 1 ? 'skill' : 'skills'}
        </span>
      </div>

      {helperText && (
        <p className="text-xs text-[#64748b]">{helperText}</p>
      )}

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
          placeholder={`Add a ${label.toLowerCase()} item (press Enter)`}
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

      {skills.length > 0 && (
        <ul className="flex flex-wrap gap-2 pt-1" aria-label={`${label} list`}>
          {skills.map((skill, index) => (
            <li
              key={`${skill.toLowerCase()}-${index}`}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                group === 'requiredSkills'
                  ? 'border-[#c7d2fe] bg-[#eef2ff] text-[#312e81]'
                  : 'border-[#dce1eb] bg-[#f8fafc] text-[#334155]'
              }`}
            >
              <span>{skill}</span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  aria-label={`Remove ${skill}`}
                  className="cursor-pointer rounded-full p-0.5 text-current opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5b4bd6]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
