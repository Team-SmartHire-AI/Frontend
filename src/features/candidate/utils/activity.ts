import { EXCLUDED_INTERVIEW_STATES } from '../constants/interview.constants';
import type { Application, Job, Schedule } from '../types/dashboard.types';

export function summarize(applications: Application[], now = new Date()) {
  const counts = new Map<string, number>();
  const months = Array.from({ length: 6 }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    return { month: date.toLocaleDateString('en', { month: 'short' }), count: 0 };
  });
  for (const application of applications) {
    const date = new Date(application.applied_at);
    const index =
      5 - (now.getFullYear() - date.getFullYear()) * 12 - now.getMonth() + date.getMonth();
    if (!months[index] || date > now) continue;
    months[index].count++;
    counts.set(application.status, (counts.get(application.status) ?? 0) + 1);
  }
  return { counts, months, maximum: Math.max(1, ...months.map((m) => m.count)) };
}

export function upcoming(rows: Schedule[], now = Date.now()) {
  return rows
    .filter(
      (s): s is Schedule & { interview_scheduled_at: string } =>
        !!s.interview_scheduled_at &&
        Date.parse(s.interview_scheduled_at) >= now &&
        !EXCLUDED_INTERVIEW_STATES.has(s.status.trim().toUpperCase()) &&
        !EXCLUDED_INTERVIEW_STATES.has(s.candidate_response?.trim().toUpperCase() ?? ''),
    )
    .sort((a, b) => Date.parse(a.interview_scheduled_at) - Date.parse(b.interview_scheduled_at));
}

export function details(job: Job) {
  return [job.location, job.work_mode, job.employment_type]
    .filter(Boolean)
    .join(' · ')
    .replaceAll('_', ' ');
}

export function range(min?: string | number | null, max?: string | number | null) {
  if (min != null && max != null) return min + '–' + max;
  if (min != null) return 'From ' + min;
  if (max != null) return 'Up to ' + max;
  return 'Not specified';
}
