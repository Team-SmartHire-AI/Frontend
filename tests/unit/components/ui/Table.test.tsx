import { describe, expect, it, vi } from 'vitest';
import { Table } from '../../../../src/components/ui/Table';
import type { TableColumn } from '../../../../src/components/ui/Table';
import { render, screen, userEvent } from '../../../test-utils';

interface CandidateRow {
  id: string;
  name: string;
  score: number | null;
}

const columns: TableColumn<CandidateRow>[] = [
  { key: 'name', header: 'Candidate' },
  {
    key: 'score',
    header: 'Score',
    align: 'right',
    render: (row) => (row.score !== null ? `${row.score}%` : 'Pending'),
  },
];

describe('Table', () => {
  it('renders headers, rows, and custom cell renderers', () => {
    const rows: CandidateRow[] = [
      { id: '1', name: 'Alice', score: 92 },
      { id: '2', name: 'Bob', score: null },
    ];

    render(<Table columns={columns} data={rows} />);

    expect(screen.getByRole('columnheader', { name: 'Candidate' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Score' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Alice' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '92%' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Bob' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Pending' })).toBeInTheDocument();
  });

  it('renders loading and empty states', () => {
    const { rerender } = render(<Table columns={columns} data={[]} loading />);
    expect(screen.getByText('Loading data...')).toBeInTheDocument();

    rerender(
      <Table columns={columns} data={[]} emptyMessage="No candidates available." />,
    );
    expect(screen.getByText('No candidates available.')).toBeInTheDocument();
  });

  it('handles row clicks and keyboard activation when onRowClick is provided', async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();
    const rows: CandidateRow[] = [{ id: '1', name: 'Alice', score: 95 }];

    render(<Table columns={columns} data={rows} onRowClick={onRowClick} />);

    const dataRow = screen.getByRole('row', { name: /Alice/ });
    await user.click(dataRow);
    expect(onRowClick).toHaveBeenCalledWith(rows[0], 0);

    dataRow.focus();
    await user.keyboard('{Enter}');
    expect(onRowClick).toHaveBeenCalledTimes(2);
  });
});
