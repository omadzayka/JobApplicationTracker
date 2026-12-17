import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp, ArrowUpDown, Pencil, Plus, Search, Trash2, Inbox } from 'lucide-react';
import { api } from '../api/client';
import { useData } from '../context/DataContext';
import { useFetch } from '../utils/useFetch';
import { STATUSES, PRIORITIES } from '../utils/constants';
import { formatDate } from '../utils/format';
import StatusBadge, { PriorityBadge } from '../components/StatusBadge';
import CompanyLogo from '../components/CompanyLogo';
import ViewToggle from '../components/ViewToggle';
import ConfirmDialog from '../components/ConfirmDialog';
import { Spinner, ErrorBanner, EmptyState } from '../components/Feedback';

/** Waits until the user stops typing before updating (fewer API calls). */
function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

const COLUMNS = [
  { key: 'company_name', label: 'Company' },
  { key: 'job_title', label: 'Role' },
  { key: 'status', label: 'Status' },
  { key: 'priority', label: 'Priority' },
  { key: 'applied_date', label: 'Applied' },
];

export default function Applications() {
  const navigate = useNavigate();
  const { refreshKey, notifyChange, openApplicationForm } = useData();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [sort, setSort] = useState({ key: 'applied_date', order: 'desc' });
  const [toDelete, setToDelete] = useState(null);
  const debouncedSearch = useDebounced(search);

  const { data, error, loading, reload } = useFetch(
    () =>
      api.listApplications({ search: debouncedSearch, status, priority, sort: sort.key, order: sort.order }),
    [debouncedSearch, status, priority, sort, refreshKey],
  );
  const applications = data?.applications ?? [];
  const filtersActive = Boolean(search || status || priority);

  const toggleSort = (key) =>
    setSort((s) => ({ key, order: s.key === key && s.order === 'asc' ? 'desc' : 'asc' }));

  const sortIcon = (column) => {
    if (sort.key !== column) return <ArrowUpDown size={13} className="text-slate-300" aria-hidden="true" />;
    return sort.order === 'asc' ? <ArrowUp size={13} aria-hidden="true" /> : <ArrowDown size={13} aria-hidden="true" />;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Applications</h1>
          <p className="text-slate-500">{applications.length} shown</p>
        </div>
        <ViewToggle />
      </div>

      {/* Toolbar: search + filters */}
      <div className="card flex flex-col gap-3 p-3 sm:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, role or location…"
            className="input pl-9"
            aria-label="Search applications"
          />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input sm:w-44" aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={priority} onChange={(e) => setPriority(e.target.value)} className="input sm:w-40" aria-label="Filter by priority">
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
        </select>
      </div>

      <ErrorBanner message={error} onRetry={reload} />

      {loading && !data ? (
        <Spinner />
      ) : applications.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Inbox}
            title={filtersActive ? 'No matches' : 'No applications yet'}
            text={filtersActive ? 'Try a different search or clear the filters.' : 'Add the first job you applied to.'}
            action={
              filtersActive ? (
                <button type="button" className="btn-secondary" onClick={() => { setSearch(''); setStatus(''); setPriority(''); }}>
                  Clear filters
                </button>
              ) : (
                <button type="button" className="btn-primary" onClick={() => openApplicationForm()}>
                  <Plus size={16} aria-hidden="true" /> Add Application
                </button>
              )
            }
          />
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="card hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-slate-50/60 text-xs tracking-wide text-slate-500 uppercase">
                <tr>
                  {COLUMNS.map((c) => (
                    <th key={c.key} scope="col" className="px-4 py-3 font-medium" aria-sort={sort.key === c.key ? (sort.order === 'asc' ? 'ascending' : 'descending') : 'none'}>
                      <button type="button" className="inline-flex items-center gap-1 uppercase hover:text-slate-800" onClick={() => toggleSort(c.key)}>
                        {c.label} {sortIcon(c.key)}
                      </button>
                    </th>
                  ))}
                  <th scope="col" className="px-4 py-3 font-medium">Location</th>
                  <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {applications.map((a) => (
                  <tr
                    key={a.id}
                    className="cursor-pointer hover:bg-slate-50"
                    onClick={() => navigate(`/applications/${a.id}`)}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <CompanyLogo companyName={a.company_name} jobUrl={a.job_url} size="sm" />
                        <Link
                          to={`/applications/${a.id}`}
                          className="font-medium text-slate-900 hover:underline"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {a.company_name}
                        </Link>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{a.job_title}</td>
                    <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                    <td className="px-4 py-3"><PriorityBadge priority={a.priority} /></td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">{formatDate(a.applied_date)}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {a.location || '—'}
                      {a.work_mode && <span className="ml-1 text-xs text-slate-400">· {a.work_mode}</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                        <button type="button" className="btn-ghost" onClick={() => openApplicationForm(a)} aria-label={`Edit ${a.company_name}`}>
                          <Pencil size={15} />
                        </button>
                        <button type="button" className="btn-ghost hover:text-rose-600" onClick={() => setToDelete(a)} aria-label={`Delete ${a.company_name}`}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile list */}
          <ul className="space-y-3 md:hidden">
            {applications.map((a) => (
              <li key={a.id}>
                <Link to={`/applications/${a.id}`} className="card flex items-center gap-3 p-3">
                  <CompanyLogo companyName={a.company_name} jobUrl={a.job_url} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-slate-900">{a.company_name}</p>
                    <p className="truncate text-sm text-slate-600">{a.job_title}</p>
                    <p className="mt-1 text-xs text-slate-400">{formatDate(a.applied_date)}</p>
                  </div>
                  <StatusBadge status={a.status} />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {toDelete && (
        <ConfirmDialog
          title="Delete application?"
          message={`"${toDelete.job_title}" at ${toDelete.company_name} and its history will be permanently deleted.`}
          onCancel={() => setToDelete(null)}
          onConfirm={async () => {
            await api.deleteApplication(toDelete.id);
            setToDelete(null);
            notifyChange();
          }}
        />
      )}
    </div>
  );
}
