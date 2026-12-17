import { Link } from 'react-router-dom';
import { ArrowRight, BellRing, CalendarClock, History, Plus, Target } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useFetch } from '../utils/useFetch';
import { formatDate, formatDateTime, relativeDay } from '../utils/format';
import AnalyticsSummaryWidget from '../components/AnalyticsSummaryWidget';
import StatusChart from '../components/StatusChart';
import StatusBadge from '../components/StatusBadge';
import { Spinner, ErrorBanner, EmptyState } from '../components/Feedback';

function Panel({ title, icon: Icon, children, action }) {
  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold text-slate-900">
          {Icon && <Icon size={18} className="text-slate-500" aria-hidden="true" />}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function WeeklyGoal({ weekly }) {
  const pct = weekly.goal > 0 ? Math.min(100, Math.round((weekly.applied / weekly.goal) * 100)) : 0;
  const done = weekly.goal > 0 && weekly.applied >= weekly.goal;
  return (
    <section className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
      <div className="flex items-center gap-3 sm:w-64">
        <span className="rounded-lg bg-ink/10 p-2 text-ink">
          <Target size={18} aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-semibold text-slate-900">Weekly goal</p>
          <p className="text-xs text-slate-500">
            {weekly.applied} of {weekly.goal} applications this week
          </p>
        </div>
      </div>
      <div className="flex-1">
        <div
          className="h-3 overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Weekly goal progress"
        >
          <div
            className={`h-full rounded-full transition-all ${done ? 'bg-emerald-500' : 'bg-ink'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
      <p className="text-sm font-medium text-slate-700 sm:w-28 sm:text-right">
        {done ? '🎉 Goal reached' : `${pct}%`}
      </p>
    </section>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { refreshKey, openApplicationForm } = useData();
  // refreshKey changes after every create/update/delete -> stats refetch.
  const { data, error, loading, reload } = useFetch(() => api.stats(), [refreshKey]);

  const firstName = user.full_name.split(' ')[0];

  if (loading && !data) return <Spinner />;
  if (error && !data) return <ErrorBanner message={error} onRetry={reload} />;

  const { summary, byStatus, weekly, upcomingInterviews, followUpsDue, recentActivity } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Hi {firstName} 👋</h1>
        <p className="text-slate-500">Here is how your job search is going.</p>
      </div>

      {summary.total === 0 ? (
        <div className="card">
          <EmptyState
            icon={Plus}
            title="Add your first application"
            text="Once you add applications, your stats, charts and reminders appear here."
            action={
              <button type="button" className="btn-primary" onClick={() => openApplicationForm()}>
                <Plus size={16} aria-hidden="true" /> Add Application
              </button>
            }
          />
        </div>
      ) : (
        <>
          <AnalyticsSummaryWidget summary={summary} />
          <WeeklyGoal weekly={weekly} />

          <div className="grid gap-6 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <Panel
                title="Applications by status"
                action={
                  <Link to="/board" className="inline-flex items-center gap-1 text-sm font-medium text-ink">
                    Open board <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                }
              >
                <StatusChart byStatus={byStatus} />
              </Panel>
            </div>

            <div className="lg:col-span-2">
              <Panel title="Upcoming interviews" icon={CalendarClock}>
                {upcomingInterviews.length === 0 ? (
                  <p className="text-sm text-slate-500">No interviews scheduled yet. Keep going!</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {upcomingInterviews.map((a) => (
                      <li key={a.id}>
                        <Link to={`/applications/${a.id}`} className="block py-3 hover:bg-slate-50">
                          <p className="text-sm font-medium text-slate-900">{a.company_name}</p>
                          <p className="text-xs text-slate-500">{a.job_title}</p>
                          <p className="mt-1 text-xs font-medium text-amber-700">
                            {formatDateTime(a.next_interview_date)}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Follow-ups due" icon={BellRing}>
              {followUpsDue.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Nothing due. Set a follow-up date on an application to get a reminder here.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {followUpsDue.map((a) => {
                    const when = relativeDay(a.follow_up_date);
                    const overdue = when.includes('ago') || when === 'yesterday';
                    return (
                      <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                        <Link to={`/applications/${a.id}`} className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">{a.company_name}</p>
                          <p className="truncate text-xs text-slate-500">{a.job_title}</p>
                        </Link>
                        <span
                          className={`shrink-0 rounded-md px-2 py-1 text-xs font-medium ${
                            overdue ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-700'
                          }`}
                          title={formatDate(a.follow_up_date)}
                        >
                          {overdue ? `Overdue · ${when}` : when}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>

            <Panel title="Recent activity" icon={History}>
              <ul className="space-y-3">
                {recentActivity.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-3 text-sm">
                    <Link to={`/applications/${e.application_id}`} className="min-w-0 truncate text-slate-700">
                      <span className="font-medium text-slate-900">{e.company_name}</span>
                      {e.from_status ? ' moved to' : ' added as'}
                    </Link>
                    <StatusBadge status={e.to_status} />
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
