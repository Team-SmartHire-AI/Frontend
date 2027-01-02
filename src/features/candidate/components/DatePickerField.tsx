import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';

interface DatePickerFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (isoDate: string) => void;
  error?: string;
  placeholder?: string;
  disabled?: boolean;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;
const MIN_YEAR = 1940;

function parseIsoDate(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== m - 1 ||
    date.getDate() !== d
  ) {
    return null;
  }
  return date;
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const mm = String(monthIndex + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function formatDisplayDate(iso?: string | null): string {
  if (!iso) return '';
  const parsed = parseIsoDate(iso);
  if (!parsed) return '';
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export const DatePickerField = ({
  id,
  label,
  value,
  onChange,
  error,
  placeholder = 'Select date',
  disabled = false,
}: DatePickerFieldProps) => {
  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);
  const maxYear = today.getFullYear();

  const selectedDate = parseIsoDate(value);
  const [isOpen, setIsOpen] = useState(false);
  const [viewYear, setViewYear] = useState(
    selectedDate?.getFullYear() ?? Math.max(MIN_YEAR, maxYear - 22),
  );
  const [viewMonth, setViewMonth] = useState(selectedDate?.getMonth() ?? 0);

  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const years = useMemo(() => {
    const list: number[] = [];
    for (let y = maxYear; y >= MIN_YEAR; y -= 1) {
      list.push(y);
    }
    return list;
  }, [maxYear]);

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      if (viewYear > MIN_YEAR) {
        setViewYear((y) => y - 1);
        setViewMonth(11);
      }
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      if (viewYear < maxYear) {
        setViewYear((y) => y + 1);
        setViewMonth(0);
      }
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const formattedValue = formatDisplayDate(value);

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-medium text-[#4b5563]"
      >
        {label}
      </label>

      <div className="relative flex items-center">
        <button
          id={id}
          type="button"
          disabled={disabled}
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          onClick={() => {
            if (disabled) return;
            if (!isOpen && selectedDate) {
              setViewYear(selectedDate.getFullYear());
              setViewMonth(selectedDate.getMonth());
            }
            setIsOpen((prev) => !prev);
          }}
          className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm outline-none transition-colors focus:border-[#5b46f6] ${
            disabled
              ? 'cursor-not-allowed bg-[#f8f9fc] text-[#94a3b8] border-[#e2e8f0]'
              : 'bg-[#ffffff]'
          } ${error ? 'border-[#dc2626]' : 'border-[#cbd5e1]'}`}
        >
          <span
            className={
              disabled
                ? 'text-[#94a3b8]'
                : formattedValue
                  ? 'text-[#101b35]'
                  : 'text-[#94a3b8]'
            }
          >
            {disabled ? 'Present' : formattedValue || placeholder}
          </span>
          <Calendar
            className={`h-4 w-4 shrink-0 text-[#6b7280] ${
              formattedValue ? 'mr-6' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {formattedValue && (
          <button
            type="button"
            aria-label="Clear date of birth"
            onClick={(event) => {
              event.stopPropagation();
              onChange('');
            }}
            className="absolute right-3 rounded-full p-0.5 text-[#94a3b8] transition-colors hover:bg-[#f1f5f9] hover:text-[#101b35]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Choose date of birth"
          className="absolute left-0 top-full z-40 mt-2 w-72 rounded-2xl border border-[#e6eaf3] bg-[#ffffff] p-4 shadow-xl"
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label="Previous month"
              onClick={handlePrevMonth}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#e6eaf3] text-[#4b5563] hover:bg-[#f8f9fc] hover:text-[#101b35]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-1.5">
              <select
                aria-label="Month"
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className="rounded-lg border border-[#e6eaf3] bg-[#f8f9fc] px-2 py-1 text-xs font-semibold text-[#101b35] outline-none focus:border-[#5b46f6]"
              >
                {MONTH_NAMES.map((month, idx) => (
                  <option key={month} value={idx}>
                    {month.slice(0, 3)}
                  </option>
                ))}
              </select>

              <select
                aria-label="Year"
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="rounded-lg border border-[#e6eaf3] bg-[#f8f9fc] px-2 py-1 text-xs font-semibold text-[#101b35] outline-none focus:border-[#5b46f6]"
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              aria-label="Next month"
              onClick={handleNextMonth}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#e6eaf3] text-[#4b5563] hover:bg-[#f8f9fc] hover:text-[#101b35]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((day) => (
              <span
                key={day}
                className="py-1 text-[11px] font-semibold text-[#94a3b8]"
              >
                {day}
              </span>
            ))}

            {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
              <span key={`empty-${idx}`} />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const cellDate = new Date(viewYear, viewMonth, day);
              const isFuture = cellDate.getTime() > today.getTime();
              const iso = toIsoDate(viewYear, viewMonth, day);
              const isSelected = value === iso;
              const isToday = cellDate.getTime() === today.getTime();

              return (
                <button
                  key={iso}
                  type="button"
                  disabled={isFuture}
                  onClick={() => {
                    onChange(iso);
                    setIsOpen(false);
                  }}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-medium transition-colors ${
                    isSelected
                      ? 'bg-[#5b46f6] font-semibold text-[#ffffff]'
                      : isToday
                        ? 'border border-[#5b46f6] text-[#5b46f6] hover:bg-[#eef2ff]'
                        : 'text-[#101b35] hover:bg-[#f3f5fa]'
                  } disabled:cursor-not-allowed disabled:text-[#cbd5e1] disabled:hover:bg-transparent`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-1 text-xs font-medium text-[#dc2626]">
          {error}
        </p>
      )}
    </div>
  );
};
