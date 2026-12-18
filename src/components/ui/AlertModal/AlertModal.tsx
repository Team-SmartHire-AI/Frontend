import { useEffect, useId, useRef, type FC } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../Button';
import {
  ALERT_MODAL_BACKDROP_CLASSES,
  ALERT_MODAL_DESCRIPTION_CLASSES,
  ALERT_MODAL_FOOTER_CLASSES,
  ALERT_MODAL_PANEL_CLASSES,
  ALERT_MODAL_TITLE_CLASSES,
} from './AlertModal.styles';
import type { AlertModalProps } from './AlertModal.types';

export const AlertModal: FC<AlertModalProps> = ({
  isOpen,
  title,
  description,
  onCancel,
  onConfirm,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  loading = false,
  confirmVariant = 'purple',
}) => {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    previousActiveElementRef.current = document.activeElement as HTMLElement | null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus the modal panel on open for screen readers & keyboard navigation
    panelRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !loading) {
        event.preventDefault();
        onCancel();
        return;
      }

      if (event.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
      previousActiveElementRef.current?.focus();
    };
  }, [isOpen, loading, onCancel]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className={ALERT_MODAL_BACKDROP_CLASSES}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) {
          onCancel();
        }
      }}
    >
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={ALERT_MODAL_PANEL_CLASSES}
      >
        <h2 id={titleId} className={ALERT_MODAL_TITLE_CLASSES}>
          {title}
        </h2>

        {description && (
          <p id={descriptionId} className={ALERT_MODAL_DESCRIPTION_CLASSES}>
            {description}
          </p>
        )}

        <div className={ALERT_MODAL_FOOTER_CLASSES}>
          <Button
            variant="purpleText"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelText}
          </Button>
          <Button
            variant={confirmVariant}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
};
