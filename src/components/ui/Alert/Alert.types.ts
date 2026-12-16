import type { ReactNode } from 'react';

export type AlertType = 'success' | 'error' | 'warning' | 'info';

export interface AlertProps {
  type?: AlertType;
  title: string;
  description?: string;
  icon?: ReactNode;
  dismissible?: boolean;
  onClose?: () => void;
  className?: string;
}
