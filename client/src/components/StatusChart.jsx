import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { STATUSES, STATUS_STYLES } from '../utils/constants';

/** Doughnut chart of applications per status, with a legend that doubles as a data table. */
export default function StatusChart({ byStatus }) {
  const data = STATUSES.map((s) => ({ name: s, value: byStatus[s] || 0 }));
  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="relative h-48 w-48 shrink-0">
        {total > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data.filter((d) => d.value > 0)}
                dataKey="value"
                nameKey="name"
                innerRadius="62%"
                outerRadius="100%"
                paddingAngle={2}
                stroke="none"
                isAnimationActive={false}
              >
                {data
                  .filter((d) => d.value > 0)
                  .map((d) => (
                    <Cell key={d.name} fill={STATUS_STYLES[d.name].chart} />
                  ))}
              </Pie>
              <Tooltip formatter={(value, name) => [value, name]} />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full w-full rounded-full border-[18px] border-slate-100" />
        )}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-semibold text-slate-900">{total}</span>
          <span className="text-xs text-slate-500">applications</span>
        </div>
      </div>

      <ul className="w-full space-y-2 text-sm">
        {data.map((d) => (
          <li key={d.name} className="flex items-center gap-3">
            <span className={`h-2.5 w-2.5 rounded-full ${STATUS_STYLES[d.name].dot}`} aria-hidden="true" />
            <span className="flex-1 text-slate-700">{d.name}</span>
            <span className="font-medium text-slate-900 tabular-nums">{d.value}</span>
            <span className="w-12 text-right text-xs text-slate-400 tabular-nums">
              {total ? Math.round((d.value / total) * 100) : 0}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
