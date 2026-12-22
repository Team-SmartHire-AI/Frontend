import { describe, expect, it, vi } from 'vitest';
import { AlertModal } from '../../../../src/components/ui/AlertModal';
import { render, screen, userEvent } from '../../../test-utils';

describe('AlertModal', () => {
  it('renders nothing when isOpen is false', () => {
    render(
      <AlertModal
        isOpen={false}
        title="Delete Item"
        onCancel={() => {}}
        onConfirm={() => {}}
      />,
    );

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('renders dialog in a portal and invokes onConfirm and onCancel', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const onConfirm = vi.fn();

    render(
      <AlertModal
        isOpen
        title="Delete Job Posting"
        description="This action cannot be undone."
        confirmText="Delete"
        cancelText="Keep"
        onCancel={onCancel}
        onConfirm={onConfirm}
      />,
    );

    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveTextContent('Delete Job Posting');
    expect(dialog).toHaveTextContent('This action cannot be undone.');
    expect(document.body.style.overflow).toBe('hidden');

    await user.click(screen.getByRole('button', { name: 'Keep' }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape key when not loading and prevents closing while loading', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();

    const { rerender, unmount } = render(
      <AlertModal
        isOpen
        title="Confirm Action"
        onCancel={onCancel}
        onConfirm={() => {}}
        loading={false}
      />,
    );

    await user.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);

    rerender(
      <AlertModal
        isOpen
        title="Confirm Action"
        onCancel={onCancel}
        onConfirm={() => {}}
        loading
      />,
    );

    await user.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled();

    unmount();
    expect(document.body.style.overflow).toBe('');
  });
});
