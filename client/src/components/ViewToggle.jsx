import { NavLink } from 'react-router-dom';
import { Table2, Columns3 } from 'lucide-react';

/** "Table | Board" switch at the top right of the tracker (proposal, Screen 3). */
export default function ViewToggle() {
  const cls = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
      isActive ? 'bg-white text-ink shadow-sm' : 'text-slate-600 hover:text-slate-900'
    }`;
  return (
    <div className="inline-flex rounded-lg bg-slate-100 p-1" role="group" aria-label="Choose view">
      <NavLink to="/applications" end className={cls}>
        <Table2 size={15} aria-hidden="true" /> Table
      </NavLink>
      <NavLink to="/board" className={cls}>
        <Columns3 size={15} aria-hidden="true" /> Board
      </NavLink>
    </div>
  );
}
