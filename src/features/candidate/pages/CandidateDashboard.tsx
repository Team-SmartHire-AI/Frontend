import { ArrowRight, CodeXml, Layers, Cloud } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCandidateDashboard } from '../hooks/useCandidateDashboard';
import { useAppSelector } from '../../../store/hooks';
import { ROUTES } from '../../../router/routes';
import { details, range, summarize, upcoming } from '../utils/activity';
import { ActivityList } from '../components/ActivityList';
import {
  CANDIDATE_DASHBOARD_COLORS,
  DASHBOARD_UNAVAILABLE,
  CANDIDATE_DASHBOARD_METRICS,
  CANDIDATE_DASHBOARD_STEPS,
} from '../constants/dashboard.constants';

const icons = [Layers, CodeXml, Cloud];
const heading = 'text-[18px] font-bold tracking-tight';
const caption = 'mt-1 text-xs text-[#607097]';
const badge = 'rounded-full bg-[#e6f6f1] px-3 py-1.5 text-[11px] font-semibold text-[#08765c]';

export function CandidateDashboard() {
  const { data, failure, pending, refreshing, connected, reload } = useCandidateDashboard();
  const status = useAppSelector((state) => state.auth.user?.status);
  const { months, counts, maximum } = summarize(data.applications ?? []);
  const scheduled = data.interviews && upcoming(data.interviews);
  const missing = pending ? 'Loading…' : 'Unavailable';
  const metrics = [
    [data.applications?.length ?? '—', data.applications ? 'View history' : missing],
    [
      scheduled?.length ?? '—',
      scheduled?.length
        ? 'Next: ' + new Date(scheduled[0].interview_scheduled_at).toLocaleDateString()
        : scheduled
          ? 'None upcoming'
          : missing,
    ],
    [data.user?.status ?? status, 'View profile'],
  ];
  return (
    <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-8 sm:py-8 xl:px-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-[21px] font-bold tracking-tight">Your career at a glance</h1>
          <p className="text-sm text-[#607097]">
            A quick snapshot of your progress and next steps.
          </p>
        </div>
        <button
          className="text-sm font-semibold text-indigo-700"
          disabled={refreshing}
          onClick={reload}
        >
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>
      {data.user && (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-slate-600" role="status">
          <span className={connected && !data.degraded ? badge : 'rounded-full bg-amber-50 px-3 py-1.5 text-amber-900'}>
            {connected && !data.degraded ? 'Live updates connected' : 'Periodic updates'}
          </span>
          {Object.entries(data.stale ?? {}).map(([section, time]) => (
            <span key={section} className="rounded-lg bg-amber-50 px-3 py-2 text-amber-950">
              Showing saved {section} from {new Date(time).toLocaleString()}. Details may have changed.
            </span>
          ))}
        </div>
      )}
      {!pending && !data.user && (
        <p role="status" className="mb-5 text-sm text-slate-600">
          {failure?.message ?? DASHBOARD_UNAVAILABLE}
        </p>
      )}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_29%] xl:gap-8">
        <div className="grid min-w-0 gap-6 xl:gap-7">
          <div className="grid gap-3 sm:grid-cols-3 xl:gap-5">
            {CANDIDATE_DASHBOARD_METRICS.map(([label, Icon, to], i) => (
              <Link
                key={label}
                to={to}
                className="relative grid grid-cols-[1fr_auto] items-center rounded-2xl bg-white p-4 text-left hover:shadow-sm sm:block sm:min-h-[120px] xl:p-[18px]"
              >
                <span className="block text-xs font-medium text-[#607097]">{label}</span>
                <span
                  className={`absolute top-5 right-4 hidden size-8 place-items-center rounded-[10px] min-[1400px]:grid ${CANDIDATE_DASHBOARD_COLORS[i].background} ${CANDIDATE_DASHBOARD_COLORS[i].text}`}
                >
                  <Icon size={16} />
                </span>
                <strong className="row-span-2 block text-3xl sm:mt-2">{metrics[i][0]}</strong>
                <span
                  className={`mt-1 block text-xs font-semibold sm:mt-2.5 ${CANDIDATE_DASHBOARD_COLORS[i].text}`}
                >
                  {metrics[i][1]}
                </span>
              </Link>
            ))}
          </div>
          <section className="rounded-2xl bg-white p-5 sm:min-h-[300px] sm:p-6">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className={heading}>Latest jobs</h2>
                <p className={caption}>Recently posted opportunities</p>
              </div>
              <Link
                className="shrink-0 pt-2 text-xs font-bold text-[#6745e6]"
                to={ROUTES.CANDIDATE_JOBS}
              >
                View all
              </Link>
            </div>
            <div className="mt-2">
              {!data.jobs ? (
                <p className="mt-8 text-sm">{pending ? 'Loading jobs…' : 'Jobs unavailable.'}</p>
              ) : (
                !data.jobs.length && <p>No jobs available.</p>
              )}
              {data.jobs?.slice(0, 3).map((job, i) => {
                const Icon = icons[i];
                return (
                  <Link
                    key={job.id}
                    to={ROUTES.CANDIDATE_JOBS}
                    className="grid min-h-[65px] [overflow-wrap:anywhere] w-full grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1 border-b border-[#e6eaf2] py-3 text-left hover:bg-slate-50 sm:grid-cols-[auto_1fr_20%_20%] sm:gap-x-4 sm:py-2"
                  >
                    <span
                      className={`grid size-10 place-items-center rounded-xl ${CANDIDATE_DASHBOARD_COLORS[i].background} ${CANDIDATE_DASHBOARD_COLORS[i].text}`}
                    >
                      <Icon size={20} />
                    </span>
                    <span>
                      <strong className="block text-sm">{job.title}</strong>
                      <span className="text-[11px] text-[#607097]">{details(job)}</span>
                    </span>
                    <span className="col-start-2 text-xs font-bold sm:col-auto">
                      {range(job.salary_min, job.salary_max)}
                    </span>
                    <span
                      className={`col-start-3 row-start-1 w-fit sm:col-auto sm:row-auto ${badge}`}
                    >
                      {job.status}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
        <section className="rounded-2xl bg-white p-5 sm:p-6">
          <h2 className={heading}>Your next steps</h2>
          <p className={caption}>Small actions that make a big difference.</p>
          <div className="mt-3">
            {CANDIDATE_DASHBOARD_STEPS.map(([title, subtitle, Icon, to], i) => (
              <Link
                key={title}
                to={to}
                className="flex min-h-20 w-full items-center gap-3 border-b border-[#e6eaf2] text-left hover:bg-slate-50 xl:min-h-[92px]"
              >
                <span
                  className={`grid size-9 shrink-0 place-items-center rounded-xl ${CANDIDATE_DASHBOARD_COLORS[i].background} ${CANDIDATE_DASHBOARD_COLORS[i].text}`}
                >
                  <Icon size={18} />
                </span>
                <span>
                  <strong className="block text-sm">{title}</strong>
                  <span className="text-xs text-[#607097]">{subtitle}</span>
                </span>
                <ArrowRight
                  size={16}
                  className={`ml-auto shrink-0 ${CANDIDATE_DASHBOARD_COLORS[i].text}`}
                />
              </Link>
            ))}
          </div>
        </section>
      </div>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {[false, true].map((interviews) => (
          <section key={String(interviews)} className="rounded-2xl bg-white p-6 text-sm">
            <h2 className={heading}>
              {interviews ? 'Upcoming interviews' : 'Recent applications'}
            </h2>
            <div className="mt-3">
              <ActivityList data={data} pending={pending} interviews={interviews} limit={3} />
            </div>
          </section>
        ))}
      </div>
      <section className="mt-6 rounded-2xl bg-white p-5 sm:min-h-[260px] sm:p-6">
        <h2 className={heading}>Application activity</h2>
        <p className={caption}>Your application activity over the last 6 months</p>
        {!data.applications ? (
          <p className="mt-6 text-sm">
            {pending ? 'Loading…' : 'Application activity unavailable.'}
          </p>
        ) : (
          <div className="mt-7 grid items-center gap-6 sm:grid-cols-[2fr_1fr]">
            <ul
              className="flex h-[136px] items-end justify-around sm:pl-5"
              aria-label="Monthly application counts"
            >
              {months.map(({ month, count }) => (
                <li
                  key={month}
                  className="group relative flex flex-col items-center gap-3 text-[11px] text-[#607097]"
                >
                  <span className="absolute -top-5 opacity-0 group-hover:opacity-100">
                    {count}
                    <span className="sr-only"> applications in </span>
                  </span>
                  <span
                    className="w-7 rounded-lg bg-[#efedff] group-hover:bg-[#b6a7ff] sm:w-[34px]"
                    style={{ height: (count / maximum) * 102 }}
                  />
                  {month}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2">
              {Array.from(counts, ([label, count]) => (
                <span key={label} className={badge}>
                  {label}: {count}
                </span>
              ))}
              {!counts.size && <p>No applications in the last 6 months.</p>}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
