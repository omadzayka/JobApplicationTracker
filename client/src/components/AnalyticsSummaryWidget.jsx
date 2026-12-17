import { Send, CalendarCheck, Trophy, MessageSquareReply } from 'lucide-react';

function KpiCard({ icon: Icon, label, value, hint, accent }) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={`rounded-lg p-2 ${accent}`}>
          <Icon size={16} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

/** The four KPI cards at the top of the dashboard (proposal: "AnalyticsSummaryWidget"). */
export default function AnalyticsSummaryWidget({ summary }) {
  return (
    <section aria-label="Summary statistics" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <KpiCard
        icon={Send}
        label="Total applied"
        value={summary.sent}
        hint={`${summary.total - summary.sent} more on your wishlist`}
        accent="bg-sky-50 text-sky-700"
      />
      <KpiCard
        icon={CalendarCheck}
        label="Interviews scheduled"
        value={summary.upcomingInterviewCount}
        hint={`${summary.interviewRate}% reach interview stage`}
        accent="bg-amber-50 text-amber-700"
      />
      <KpiCard
        icon={Trophy}
        label="Offers"
        value={summary.offers}
        hint={`${summary.offerRate}% offer rate`}
        accent="bg-emerald-50 text-emerald-700"
      />
      <KpiCard
        icon={MessageSquareReply}
        label="Response rate"
        value={`${summary.responseRate}%`}
        hint="Companies that replied at all"
        accent="bg-violet-50 text-violet-700"
      />
    </section>
  );
}
