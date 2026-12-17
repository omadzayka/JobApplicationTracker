/** App wordmark: three bars that look like Kanban columns. */
export default function Logo({ light = false }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill={light ? '#ffffff' : '#1f3a5f'} />
        <rect x="7" y="9" width="5" height="14" rx="1.5" fill={light ? '#1f3a5f' : '#ffffff'} />
        <rect x="13.5" y="9" width="5" height="10" rx="1.5" fill="#9fd8c4" />
        <rect x="20" y="9" width="5" height="6" rx="1.5" fill="#f4b860" />
      </svg>
      <span className={`text-lg font-bold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>JobTrack</span>
    </span>
  );
}
