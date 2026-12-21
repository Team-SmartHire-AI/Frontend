import { describe, expect, it, vi } from 'vitest';
import { Alert } from '../../../../src/components/ui/Alert';
import { render, screen, userEvent } from '../../../test-utils';

describe('Alert', () => {
  it('renders title and description with status role for info and success', () => {
    const { rerender } = render(
      <Alert type="info" title="Heads up" description="Profile is under review" />,
    );

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Heads up');
    expect(status).toHaveTextContent('Profile is under review');

    rerender(<Alert type="success" title="Saved" />);
    expect(screen.getByRole('status')).toHaveTextContent('Saved');
  });

  it('uses alert role for warning and error types', () => {
    const { rerender } = render(<Alert type="warning" title="Expiring soon" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Expiring soon');

    rerender(<Alert type="error" title="Upload failed" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Upload failed');
  });

  it('calls onClose when dismissible close button is clicked', async () => {
    const user = userEvent.setup();
    const handleClose = vi.fn();

    render(<Alert type="info" title="Notice" dismissible onClose={handleClose} />);

    const closeBtn = screen.getByRole('button', { name: 'Dismiss alert' });
    await user.click(closeBtn);

    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('supports custom icon and hiding icon with null', () => {
    const { rerender } = render(
      <Alert title="Custom" icon={<span data-testid="custom-icon">!</span>} />,
    );
    expect(screen.getByTestId('custom-icon')).toBeInTheDocument();

    rerender(<Alert title="No icon" icon={null} />);
    expect(screen.queryByTestId('custom-icon')).not.toBeInTheDocument();
  });
});
