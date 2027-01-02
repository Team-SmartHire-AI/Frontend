import type { Dashboard } from '../types/dashboard.types';
import { upcoming } from '../utils/activity';

export function ActivityList({
  data,
  interviews,
  limit,
  pending,
}: {
  data: Dashboard;
  interviews: boolean;
  limit?: number;
  pending: boolean;
}) {
  if (pending) return <p>Loading…</p>;
  const rows = interviews
    ? data.interviews &&
      upcoming(data.interviews).map((row) => ({
        id: row.id,
        title: new Date(row.interview_scheduled_at).toLocaleString(),
        detail: [row.status, row.candidate_response].filter(Boolean).join(' · '),
      }))
    : data.applications?.map((row) => ({
        id: row.id,
        title: row.job_title ?? data.jobs?.find((job) => job.id === row.job_id)?.title ?? 'Application',
        detail: new Date(row.applied_at).toLocaleDateString() + ' · ' + row.status,
      }));
  if (!rows) return <p>{interviews ? 'Interview schedules' : 'Applications'} unavailable.</p>;
  if (!rows.length) return <p>{interviews ? 'No upcoming interviews.' : 'No applications yet.'}</p>;
  return (
    <ul className="divide-y divide-slate-100">
      {rows.slice(0, limit).map((row) => (
        <li key={row.id} className="py-3 break-words">
          <strong>{row.title}</strong>
          <p className="mt-1 text-xs text-slate-600">{row.detail}</p>
        </li>
      ))}
    </ul>
  );
}
