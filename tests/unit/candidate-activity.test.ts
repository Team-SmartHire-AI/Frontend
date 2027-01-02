import { expect, it } from 'vitest';
import { summarize, upcoming } from '../../src/features/candidate/utils/activity';

it('groups by status and counts six calendar months across year boundaries', () => {
  const now = new Date(2026, 1, 10);
  const rows = [7, 8, 11, 11, 13].map((month, index) => ({
    id: crypto.randomUUID(),
    candidate_id: 'candidate',
    job_id: crypto.randomUUID(),
    applied_at: new Date(2025, month, 2).toISOString(),
    status: index === 0 ? 'REJECTED' : 'APPLIED',
  }));
  const { counts, months } = summarize(rows, now);
  expect(months.map((row) => row.count)).toEqual([1, 0, 0, 2, 0, 1]);
  expect(counts.get('APPLIED')).toBe(4);
  expect(counts.has('REJECTED')).toBe(false);
});

it('uses the same inclusive start and current time for status totals and chart bars', () => {
  const now = new Date(2026, 1, 10, 12);
  const start = new Date(2025, 8, 1);
  const rows = [+start - 1, +start, +now, +now + 1].map((time, index) => ({
    id: crypto.randomUUID(),
    candidate_id: 'candidate',
    job_id: crypto.randomUUID(),
    applied_at: new Date(time).toISOString(),
    status: index < 2 ? 'APPLIED' : 'REJECTED',
  }));
  const { counts, months } = summarize(rows, now);
  expect(Object.fromEntries(counts)).toEqual({ APPLIED: 1, REJECTED: 1 });
  expect(months.map((row) => row.count)).toEqual([1, 0, 0, 0, 0, 1]);
});

it('omits past and unscheduled interviews and shows the nearest first', () => {
  const now = Date.now();
  const rows = [10000, -1000, null, 5000].map((delay) => ({
    id: crypto.randomUUID(),
    interview_id: crypto.randomUUID(),
    interview_scheduled_at: delay === null ? null : new Date(now + delay).toISOString(),
    status: 'SCHEDULED',
  }));
  expect(upcoming(rows, now)).toEqual([rows[3], rows[0]]);
});

it('excludes inactive schedules and negative responses even for future dates', () => {
  const now = Date.now();
  const scheduled = {
    id: crypto.randomUUID(),
    interview_id: crypto.randomUUID(),
    interview_scheduled_at: new Date(now + 60000).toISOString(),
    status: 'SCHEDULED',
    candidate_response: null,
  };
  const rows = [
    scheduled,
    ...['cancelled', 'CANCELED', 'Rejected', 'DECLINED', 'COMPLETED', 'ENDED'].map((status) => ({
      ...scheduled,
      status,
    })),
    ...[' declined ', 'REJECTED'].map((candidate_response) => ({
      ...scheduled,
      candidate_response,
    })),
  ];
  expect(upcoming(rows, now)).toEqual([scheduled]);
});
