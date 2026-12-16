import type { ButtonVariant } from '../Button';

export interface AlertModalProps {
  isOpen: boolean;
  title: string;
  description?: string;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
  confirmText?: string;
  cancelText?: string;
  loading?: boolean;
  confirmVariant?: ButtonVariant;
}
