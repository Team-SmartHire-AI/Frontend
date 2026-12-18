export interface DropdownOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface DropdownProps {
  options: DropdownOption[];
  value?: string | null;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  searchable?: boolean;
  fullWidth?: boolean;
  error?: boolean;
  errorMessage?: string;
  loading?: boolean;
  required?: boolean;
  className?: string;
  id?: string;
}
