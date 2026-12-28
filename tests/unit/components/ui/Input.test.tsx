import { describe, expect, it, vi } from 'vitest';
import { Input } from '../../../../src/components/ui/Input';
import { render, screen, userEvent } from '../../../test-utils';

describe('Input', () => {
  it('renders an accessible label linked to the input and calls onChange', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <Input
        label="Email Address"
        placeholder="name@example.com"
        value=""
        onChange={handleChange}
        required
      />,
    );

    const input = screen.getByLabelText(/Email Address/);
    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute('placeholder', 'name@example.com');
    expect(input).toBeRequired();
    expect(input).toHaveAttribute('aria-invalid', 'false');

    await user.type(input, 'a');
    expect(handleChange).toHaveBeenCalledTimes(1);
  });

  it('displays error message and sets aria-invalid and aria-describedby', () => {
    render(
      <Input
        id="candidate-email"
        label="Email"
        value="bad-email"
        onChange={() => {}}
        errorMessage="Please enter a valid email address"
      />,
    );

    const input = screen.getByLabelText('Email');
    const alert = screen.getByRole('alert');

    expect(alert).toHaveTextContent('Please enter a valid email address');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'candidate-email-error');
  });

  it('supports disabled, readOnly, and leading/trailing icons', () => {
    render(
      <Input
        label="Search"
        value="react"
        onChange={() => {}}
        disabled
        readOnly
        leadingIcon={<span data-testid="lead-icon">@</span>}
        trailingIcon={<span data-testid="trail-icon">x</span>}
      />,
    );

    const input = screen.getByLabelText('Search');
    expect(input).toBeDisabled();
    expect(input).toHaveAttribute('readonly');
    expect(screen.getByTestId('lead-icon')).toBeInTheDocument();
    expect(screen.getByTestId('trail-icon')).toBeInTheDocument();
  });

  it('toggles password visibility when the eye button is clicked', async () => {
    const user = userEvent.setup();
    render(
      <Input
        label="Password"
        type="password"
        value="Secret@123"
        onChange={() => {}}
      />,
    );

    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('type', 'password');

    const showButton = screen.getByRole('button', { name: 'Show password' });
    await user.click(showButton);
    expect(input).toHaveAttribute('type', 'text');

    const hideButton = screen.getByRole('button', { name: 'Hide password' });
    await user.click(hideButton);
    expect(input).toHaveAttribute('type', 'password');
  });
});
