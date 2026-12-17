import { Flag } from 'lucide-react';
import { STATUS_STYLES, PRIORITY_STYLES } from '../utils/constants';

/** Coloured pill showing an application's stage, e.g. "Interview". */
export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.Applied;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium ${PRIORITY_STYLES[priority] ?? ''}`}>
      <Flag size={12} aria-hidden="true" />
      {priority}
    </span>
  );
}
