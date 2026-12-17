import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Banknote, BellRing, CalendarClock, CalendarDays, Check, ExternalLink, FileText,
  Mail, MapPin, Pencil, Plus, Trash2, UserRound, X,
} from 'lucide-react';
import { api } from '../api/client';
import { useData } from '../context/DataContext';
import { useFetch } from '../utils/useFetch';
import { STATUSES, PRIORITIES, STATUS_STYLES } from '../utils/constants';
import { formatDate, formatDateTime } from '../utils/format';
import CompanyLogo from '../components/CompanyLogo';
import StatusBadge from '../components/StatusBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import { Spinner, ErrorBanner } from '../components/Feedback';

function MetaRow({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3 py-2.5">
      <Icon size={16} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
      <div className="min-w-0">
        <dt className="text-xs text-slate-500">{label}</dt>
        <dd className="text-sm break-words text-slate-800">{children || '—'}</dd>
      </div>
    </div>
  );
}

function ExternalLinkText({ href, children }) {
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-ink underline">
      {children} <ExternalLink size={12} aria-hidden="true" />
    </a>
  );
}

/** Editable notes area. Saves on button click and shows a "Saved" confirmation. */
function NotesEditor({ application, onSave }) {
  const [notes, setNotes] = useState(application.notes || '');
  const [state, setState] = useState('idle'); // idle | saving | saved | error
  const dirty = notes !== (application.notes || '');

  useEffect(() => setNotes(application.notes || ''), [application.notes]);

  const save = async () => {
    setState('saving');
    try {
      await onSave({ notes });
      setState('saved');
      setTimeout(() => setState('idle'), 2000);
    } catch {
      setState('error');
    }
  };

  return (
    <section className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold text-slate-900">Notes</h2>
        {state === 'saved' && <span className="text-xs font-medium text-emerald-600">Saved ✓</span>}
        {state === 'error' && <span className="text-xs font-medium text-rose-600">Could not save</span>}
      </div>
      <label htmlFor="notes" className="sr-only">Notes</label>
      <textarea
        id="notes"
        rows={8}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        className="input resize-y"
        placeholder="Interview questions, people you talked to, salary discussions…"
      />
      <div className="mt-3 flex justify-end gap-2">
        {dirty && (
          <button type="button" className="btn-secondary" onClick={() => setNotes(application.notes || '')}>
            Discard
          </button>
        )}
        <button type="button" className="btn-primary" onClick={save} disabled={!dirty || state === 'saving'}>
          {state === 'saving' ? 'Saving…' : 'Save notes'}
        </button>
      </div>
    </section>
  );
}

/** Interview stage checklist: tick items off, add your own, remove ones you don't need. */
function Checklist({ items, onChange }) {
  const [newItem, setNewItem] = useState('');
  const done = items.filter((i) => i.done).length;

  const add = (e) => {
    e.preventDefault();
    const label = newItem.trim();
    if (!label) return;
    onChange([...items, { label, done: false }]);
    setNewItem('');
  };

  return (
    <section className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold text-slate-900">Checklist</h2>
        <span className="text-xs text-slate-500">{done}/{items.length} done</span>
      </div>
      {items.length > 0 && (
        <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full bg-emerald-500 transition-all" style={{ width: `${(done / items.length) * 100}%` }} />
        </div>
      )}
      <ul className="space-y-1">
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="group flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-slate-50">
            <button
              type="button"
              role="checkbox"
              aria-checked={item.done}
              onClick={() => onChange(items.map((it, i) => (i === index ? { ...it, done: !it.done } : it)))}
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                item.done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 bg-white'
              }`}
            >
              {item.done && <Check size={14} aria-hidden="true" />}
              <span className="sr-only">{item.label}</span>
            </button>
            <span className={`flex-1 text-sm ${item.done ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
              {item.label}
            </span>
            <button
              type="button"
              onClick={() => onChange(items.filter((_, i) => i !== index))}
              className="text-slate-300 opacity-0 group-hover:opacity-100 hover:text-rose-600 focus:opacity-100"
              aria-label={`Remove "${item.label}"`}
            >
              <X size={15} />
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-3 flex gap-2">
        <label htmlFor="new-item" className="sr-only">New checklist item</label>
        <input
          id="new-item"
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          placeholder="Add a step, e.g. Technical round"
          maxLength={100}
          className="input"
        />
        <button type="submit" className="btn-secondary" aria-label="Add item"><Plus size={16} /></button>
      </form>
    </section>
  );
}

export default function ApplicationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { refreshKey, notifyChange, openApplicationForm } = useData();
  const { data, setData, error, loading, reload } = useFetch(() => api.getApplication(id), [id, refreshKey]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [actionError, setActionError] = useState('');

  if (loading && !data) return <Spinner />;
  if (error && !data) {
    return (
      <div className="space-y-4">
        <Link to="/applications" className="inline-flex items-center gap-1 text-sm text-slate-600">
          <ArrowLeft size={16} aria-hidden="true" /> Back to applications
        </Link>
        <ErrorBanner message={error} onRetry={reload} />
      </div>
    );
  }

  const { application: a, events } = data;

  /** Save some fields, update the page with the server's answer, notify other views. */
  const update = async (fields) => {
    setActionError('');
    try {
      const res = await api.updateApplication(a.id, fields);
      setData((d) => ({ ...d, application: res.application }));
      if (fields.status) notifyChange(); // new timeline entry + dashboard stats
    } catch (err) {
      setActionError(err.message);
      throw err;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/applications" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
          <ArrowLeft size={16} aria-hidden="true" /> Back to applications
        </Link>
        <div className="flex gap-2">
          <button type="button" className="btn-secondary" onClick={() => openApplicationForm(a)}>
            <Pencil size={15} aria-hidden="true" /> Edit
          </button>
          <button type="button" className="btn-secondary text-rose-600 hover:bg-rose-50" onClick={() => setConfirmDelete(true)}>
            <Trash2 size={15} aria-hidden="true" /> Delete
          </button>
        </div>
      </div>

      <ErrorBanner message={actionError} />

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Left column: job metadata */}
        <div className="space-y-6 lg:col-span-2">
          <section className="card p-5">
            <div className="flex items-start gap-4">
              <CompanyLogo companyName={a.company_name} jobUrl={a.job_url} size="lg" />
              <div className="min-w-0">
                <h1 className="text-xl font-bold text-slate-900">{a.job_title}</h1>
                <p className="text-slate-600">{a.company_name}</p>
                <div className="mt-2"><StatusBadge status={a.status} /></div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="status" className="label text-xs">Status</label>
                <select id="status" value={a.status} onChange={(e) => update({ status: e.target.value }).catch(() => {})} className="input">
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="priority" className="label text-xs">Priority</label>
                <select id="priority" value={a.priority} onChange={(e) => update({ priority: e.target.value }).catch(() => {})} className="input">
                  {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
                </select>
              </div>
            </div>

            <dl className="mt-4 divide-y divide-line border-t border-line">
              <MetaRow icon={ExternalLink} label="Job posting">
                <ExternalLinkText href={a.job_url}>Open posting</ExternalLinkText>
              </MetaRow>
              <MetaRow icon={Banknote} label="Salary">{a.salary_range}</MetaRow>
              <MetaRow icon={MapPin} label="Location">
                {[a.location, a.work_mode].filter(Boolean).join(' · ')}
              </MetaRow>
              <MetaRow icon={CalendarDays} label="Applied">{a.applied_date && formatDate(a.applied_date)}</MetaRow>
              <MetaRow icon={CalendarClock} label="Next interview">
                {a.next_interview_date && formatDateTime(a.next_interview_date)}
              </MetaRow>
              <MetaRow icon={BellRing} label="Follow-up reminder">{a.follow_up_date && formatDate(a.follow_up_date)}</MetaRow>
              <MetaRow icon={UserRound} label="Contact">
                {a.contact_name}
                {a.contact_email && (
                  <a href={`mailto:${a.contact_email}`} className="block text-ink underline">
                    <Mail size={12} className="mr-1 inline" aria-hidden="true" />
                    {a.contact_email}
                  </a>
                )}
              </MetaRow>
              <MetaRow icon={FileText} label="Documents sent">
                {(a.resume_url || a.cover_letter_url) && (
                  <span className="flex flex-col gap-1">
                    <ExternalLinkText href={a.resume_url}>Resume / CV</ExternalLinkText>
                    <ExternalLinkText href={a.cover_letter_url}>Cover letter</ExternalLinkText>
                  </span>
                )}
              </MetaRow>
            </dl>
          </section>

          <section className="card p-5">
            <h2 className="mb-4 font-semibold text-slate-900">Timeline</h2>
            <ol className="relative space-y-4 border-l border-line pl-5">
              {events.map((e) => (
                <li key={e.id} className="relative">
                  <span
                    className={`absolute top-1 -left-[25px] h-2.5 w-2.5 rounded-full ring-4 ring-white ${STATUS_STYLES[e.to_status].dot}`}
                    aria-hidden="true"
                  />
                  <p className="text-sm text-slate-800">
                    {e.from_status ? (
                      <>Moved from <strong>{e.from_status}</strong> to <strong>{e.to_status}</strong></>
                    ) : (
                      <>Added as <strong>{e.to_status}</strong></>
                    )}
                  </p>
                  <p className="text-xs text-slate-500">{formatDateTime(e.created_at)}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* Right column: notes + checklist */}
        <div className="space-y-6 lg:col-span-3">
          <NotesEditor application={a} onSave={update} />
          <Checklist items={a.checklist || []} onChange={(checklist) => update({ checklist }).catch(() => {})} />
        </div>
      </div>

      {confirmDelete && (
        <ConfirmDialog
          title="Delete application?"
          message={`"${a.job_title}" at ${a.company_name} and its history will be permanently deleted.`}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={async () => {
            await api.deleteApplication(a.id);
            navigate('/applications', { replace: true });
            notifyChange();
          }}
        />
      )}
    </div>
  );
}
