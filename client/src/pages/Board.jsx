import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { Plus, Search } from 'lucide-react';
import { api } from '../api/client';
import { useData } from '../context/DataContext';
import { useFetch } from '../utils/useFetch';
import { STATUSES, STATUS_STYLES, STATUS_DESCRIPTIONS } from '../utils/constants';
import ApplicationCard from '../components/ApplicationCard';
import ViewToggle from '../components/ViewToggle';
import { Spinner, ErrorBanner } from '../components/Feedback';

/** A card that can be dragged. Clicking it (without dragging) opens the detail page.
 *  The "Move to" menu is a keyboard- and screen-reader-friendly alternative to dragging. */
function DraggableCard({ application, onMove }) {
  const navigate = useNavigate();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: application.id });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      role="button"
      tabIndex={0}
      aria-label={`${application.job_title} at ${application.company_name}. Press Enter to open.`}
      onClick={() => navigate(`/applications/${application.id}`)}
      onKeyDown={(e) => e.key === 'Enter' && navigate(`/applications/${application.id}`)}
      className={`cursor-grab touch-manipulation active:cursor-grabbing ${isDragging ? 'opacity-30' : ''}`}
    >
      <ApplicationCard
        application={application}
        footer={
          <div className="mt-3 border-t border-line pt-2" onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
            <label className="sr-only" htmlFor={`move-${application.id}`}>Move to</label>
            <select
              id={`move-${application.id}`}
              value={application.status}
              onChange={(e) => onMove(application, e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              className="w-full cursor-pointer rounded-md bg-transparent py-0.5 text-xs text-slate-500 hover:text-slate-800 focus:outline-none"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s === application.status ? `Status: ${s}` : `Move to ${s}`}</option>
              ))}
            </select>
          </div>
        }
      />
    </div>
  );
}

function Column({ status, applications, onMove, onAdd }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <section
      aria-label={`${status} column`}
      className="flex w-72 shrink-0 flex-col rounded-xl bg-slate-100/70 lg:w-auto lg:min-w-0 lg:flex-1"
    >
      <header className="flex items-center justify-between px-3 pt-3 pb-2">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <span className={`h-2.5 w-2.5 rounded-full ${STATUS_STYLES[status].dot}`} aria-hidden="true" />
            {status}
            <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-500">{applications.length}</span>
          </h2>
          <p className="truncate text-xs text-slate-500">{STATUS_DESCRIPTIONS[status]}</p>
        </div>
        <button type="button" className="btn-ghost" onClick={() => onAdd(status)} aria-label={`Add application to ${status}`}>
          <Plus size={16} />
        </button>
      </header>
      <div
        ref={setNodeRef}
        className={`flex min-h-40 flex-1 flex-col gap-2 rounded-b-xl p-2 transition-colors ${isOver ? 'bg-ink/10' : ''}`}
      >
        {applications.map((a) => (
          <DraggableCard key={a.id} application={a} onMove={onMove} />
        ))}
        {applications.length === 0 && (
          <p className="rounded-lg border-2 border-dashed border-slate-200 px-3 py-6 text-center text-xs text-slate-400">
            Drop a card here
          </p>
        )}
      </div>
    </section>
  );
}

export default function Board() {
  const { refreshKey, notifyChange, openApplicationForm } = useData();
  const { data, error, loading, reload } = useFetch(() => api.listApplications({ sort: 'updated_at' }), [refreshKey]);
  const [applications, setApplications] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [moveError, setMoveError] = useState('');
  const [search, setSearch] = useState('');

  // Copy server data into local state so drags can update the UI instantly.
  useEffect(() => {
    if (data) setApplications(data.applications);
  }, [data]);

  const sensors = useSensors(
    // Must move 6px before a drag starts, so a normal click still opens the card.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    // On phones: press and hold briefly to drag, so scrolling still works.
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q
      ? applications.filter((a) => `${a.company_name} ${a.job_title}`.toLowerCase().includes(q))
      : applications;
  }, [applications, search]);

  const columns = useMemo(
    () => Object.fromEntries(STATUSES.map((s) => [s, visible.filter((a) => a.status === s)])),
    [visible],
  );

  /** Optimistic update: change the UI first, then tell the server.
   *  If the server says no, put the card back and show the error. */
  const moveApplication = async (application, newStatus) => {
    if (application.status === newStatus) return;
    const previous = applications;
    setApplications((list) => list.map((a) => (a.id === application.id ? { ...a, status: newStatus } : a)));
    setMoveError('');
    try {
      await api.updateApplication(application.id, { status: newStatus });
      notifyChange(); // dashboard stats + other views refetch
    } catch (err) {
      setApplications(previous);
      setMoveError(`Could not move "${application.company_name}": ${err.message}`);
    }
  };

  const handleDragEnd = ({ active, over }) => {
    setActiveId(null);
    if (!over) return;
    const application = applications.find((a) => a.id === active.id);
    if (application) moveApplication(application, over.id);
  };

  const activeApplication = applications.find((a) => a.id === activeId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Board</h1>
          <p className="text-slate-500">Drag cards between columns to update their status.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter cards…"
              className="input w-48 pl-9"
              aria-label="Filter cards"
            />
          </div>
          <ViewToggle />
        </div>
      </div>

      <ErrorBanner message={error || moveError} onRetry={error ? reload : undefined} />

      {loading && !data ? (
        <Spinner />
      ) : (
        <DndContext
          sensors={sensors}
          onDragStart={({ active }) => setActiveId(active.id)}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveId(null)}
        >
          <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:overflow-visible lg:px-0">
            {STATUSES.map((status) => (
              <Column
                key={status}
                status={status}
                applications={columns[status]}
                onMove={moveApplication}
                onAdd={(s) =>
                  openApplicationForm(null, s === 'Wishlist' ? { status: s, applied_date: '' } : { status: s })
                }
              />
            ))}
          </div>
          <DragOverlay>
            {activeApplication && (
              <div className="w-72 rotate-2 cursor-grabbing shadow-xl">
                <ApplicationCard application={activeApplication} />
              </div>
            )}
          </DragOverlay>
        </DndContext>
      )}
    </div>
  );
}
