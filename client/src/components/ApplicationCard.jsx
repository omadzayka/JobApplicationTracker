import { CalendarClock, MapPin, StickyNote } from 'lucide-react';
import CompanyLogo from './CompanyLogo';
import { PriorityBadge } from './StatusBadge';
import { formatDate, formatDateTime } from '../utils/format';

/** Compact card used on the Kanban board. Purely visual: the board adds dragging. */
export default function ApplicationCard({ application, footer }) {
  const a = application;
  const upcoming = a.next_interview_date && new Date(a.next_interview_date) > new Date();

  return (
    <article className="card p-3 transition-shadow hover:shadow-md">
      <div className="flex items-start gap-3">
        <CompanyLogo companyName={a.company_name} jobUrl={a.job_url} size="sm" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold text-slate-900" title={a.job_title}>
            {a.job_title}
          </h3>
          <p className="truncate text-sm text-slate-600">{a.company_name}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
        <PriorityBadge priority={a.priority} />
        {a.location && (
          <span className="inline-flex items-center gap-1">
            <MapPin size={12} aria-hidden="true" />
            {a.location}
          </span>
        )}
        {a.notes && (
          <span className="inline-flex items-center gap-1" title="Has notes">
            <StickyNote size={12} aria-hidden="true" />
            Notes
          </span>
        )}
      </div>

      {upcoming ? (
        <p className="mt-2 inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800">
          <CalendarClock size={12} aria-hidden="true" />
          {formatDateTime(a.next_interview_date)}
        </p>
      ) : (
        a.applied_date && <p className="mt-2 text-xs text-slate-400">Applied {formatDate(a.applied_date)}</p>
      )}

      {footer}
    </article>
  );
}
