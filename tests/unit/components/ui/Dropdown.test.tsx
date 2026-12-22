import { describe, expect, it, vi } from 'vitest';
import { Dropdown } from '../../../../src/components/ui/Dropdown';
import type { DropdownOption } from '../../../../src/components/ui/Dropdown';
import { render, screen, userEvent } from '../../../test-utils';

const sampleOptions: DropdownOption[] = [
  { label: 'Full-time', value: 'full_time' },
  { label: 'Part-time', value: 'part_time' },
  { label: 'Contract', value: 'contract', disabled: true },
];

describe('Dropdown', () => {
  it('renders label and placeholder and selects an option on click', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Dropdown
        label="Employment Type"
        placeholder="Choose type"
        options={sampleOptions}
        value={null}
        onChange={onChange}
      />,
    );

    const trigger = screen.getByRole('combobox', { name: 'Employment Type' });
    expect(trigger).toHaveTextContent('Choose type');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await user.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const listbox = screen.getByRole('listbox');
    expect(listbox).toBeInTheDocument();

    await user.click(screen.getByRole('option', { name: 'Part-time' }));
    expect(onChange).toHaveBeenCalledWith('part_time');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('does not select disabled options', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Dropdown
        label="Role"
        options={sampleOptions}
        value={null}
        onChange={onChange}
      />,
    );

    await user.click(screen.getByRole('combobox'));
    const disabledOption = screen.getByRole('option', { name: 'Contract' });
    expect(disabledOption).toHaveAttribute('aria-disabled', 'true');

    await user.click(disabledOption);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('filters options when searchable and shows empty state when no matches', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Dropdown
        label="Type"
        options={sampleOptions}
        value="full_time"
        onChange={onChange}
        searchable
      />,
    );

    const trigger = screen.getByRole('combobox');
    expect(trigger).toHaveTextContent('Full-time');

    await user.click(trigger);

    const searchInput = screen.getByRole('textbox', { name: 'Search options' });
    await user.type(searchInput, 'Part');

    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(screen.getByRole('option', { name: 'Part-time' })).toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, 'Internship');
    expect(screen.getByText('No options found')).toBeInTheDocument();
  });

  it('supports keyboard navigation and Escape to close', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Dropdown
        label="Type"
        options={sampleOptions}
        value={null}
        onChange={onChange}
      />,
    );

    const trigger = screen.getByRole('combobox');
    trigger.focus();

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    await user.keyboard('{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenCalledWith('part_time');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('renders error and loading states properly', () => {
    const { rerender } = render(
      <Dropdown
        label="Department"
        options={sampleOptions}
        onChange={() => {}}
        errorMessage="Department is required"
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Department is required');
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-invalid', 'true');

    rerender(
      <Dropdown
        label="Department"
        options={sampleOptions}
        onChange={() => {}}
        loading
      />,
    );

    const trigger = screen.getByRole('combobox');
    expect(trigger).toBeDisabled();
    expect(trigger).toHaveTextContent('Loading...');
  });
});
