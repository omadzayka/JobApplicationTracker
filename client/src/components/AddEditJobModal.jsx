import { useState } from 'react';
import Modal from './Modal';
import { ErrorBanner } from './Feedback';
import { api } from '../api/client';
import { STATUSES, PRIORITIES, WORK_MODES } from '../utils/constants';
import { toDateTimeLocal, todayString } from '../utils/format';
import { validateApplication } from '../utils/validateApplication';

const EMPTY = {
  company_name: '',
  job_title: '',
  job_url: '',
  status: 'Applied',
  priority: 'Medium',
  applied_date: todayString(),
  next_interview_date: '',
  follow_up_date: '',
  salary_range: '',
  location: '',
  work_mode: '',
  contact_name: '',
  contact_email: '',
  resume_url: '',
  cover_letter_url: '',
  notes: '',
};

/** Turns an application from the API into form values (null -> ''). */
function toFormValues(application) {
  const values = { ...EMPTY };
  for (const key of Object.keys(EMPTY)) values[key] = application[key] ?? '';
  values.next_interview_date = toDateTimeLocal(application.next_interview_date);
  return values;
}

function Field({ label, name, error, required, children, className = '' }) {
  return (
    <div className={className}>
      <label htmlFor={name} className="label">
        {label} {required && <span className="text-rose-600">*</span>}
      </label>
      {children}
      {error && (
        <p id={`${name}-error`} className="mt-1 text-xs text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * The Add / Edit form from the proposal ("AddEditJobModal").
 * - application: pass an existing application to edit it, or null to create one
 * - defaults: optional starting values for a new application (e.g. { status: 'Interview' })
 */
export default function AddEditJobModal({ application, defaults, onClose, onSaved }) {
  const isEdit = Boolean(application);
  const [values, setValues] = useState(() =>
    isEdit ? toFormValues(application) : { ...EMPTY, ...defaults },
  );
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => {
      const next = { ...v, [name]: value };
      // Wishlist items have not been applied to yet, so clear the date for them.
      if (name === 'status' && value === 'Wishlist' && !isEdit) next.applied_date = '';
      return next;
    });
    if (errors[name]) setErrors((err) => ({ ...err, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validateApplication(values);
    setErrors(clientErrors);
    const firstInvalid = Object.keys(clientErrors)[0];
    if (firstInvalid) {
      // Jump to the first wrong field so the user sees the message
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    const payload = {
      ...values,
      // datetime-local has no time zone; convert to an ISO string the server understands
      next_interview_date: values.next_interview_date
        ? new Date(values.next_interview_date).toISOString()
        : '',
    };

    setSaving(true);
    setFormError('');
    try {
      const data = isEdit
        ? await api.updateApplication(application.id, payload)
        : await api.createApplication(payload);
      onSaved(data.application);
    } catch (err) {
      setErrors(err.details || {});
      setFormError(err.message);
      setSaving(false);
    }
  };

  const input = (name, props = {}) => (
    <input
      id={name}
      name={name}
      value={values[name]}
      onChange={handleChange}
      aria-invalid={Boolean(errors[name])}
      aria-describedby={errors[name] ? `${name}-error` : undefined}
      className={`input ${errors[name] ? 'input-error' : ''}`}
      {...props}
    />
  );

  const select = (name, options, { allowEmpty = false } = {}) => (
    <select id={name} name={name} value={values[name]} onChange={handleChange} className="input">
      {allowEmpty && <option value="">Not specified</option>}
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );

  return (
    <Modal title={isEdit ? 'Edit application' : 'Add application'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {formError && <ErrorBanner message={formError} />}

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">Job</legend>
          <Field label="Company" name="company_name" error={errors.company_name} required>
            {input('company_name', { placeholder: 'e.g. Spotify', maxLength: 120 })}
          </Field>
          <Field label="Job title" name="job_title" error={errors.job_title} required>
            {input('job_title', { placeholder: 'e.g. Frontend Intern', maxLength: 120 })}
          </Field>
          <Field label="Job posting link" name="job_url" error={errors.job_url} className="sm:col-span-2">
            {input('job_url', { type: 'url', placeholder: 'https://…' })}
          </Field>
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">Progress</legend>
          <Field label="Status" name="status">{select('status', STATUSES)}</Field>
          <Field label="Priority" name="priority">{select('priority', PRIORITIES)}</Field>
          <Field label="Date applied" name="applied_date" error={errors.applied_date}>
            {input('applied_date', { type: 'date' })}
          </Field>
          <Field label="Follow-up reminder" name="follow_up_date" error={errors.follow_up_date}>
            {input('follow_up_date', { type: 'date' })}
          </Field>
          <Field
            label="Next interview"
            name="next_interview_date"
            error={errors.next_interview_date}
            className="sm:col-span-2"
          >
            {input('next_interview_date', { type: 'datetime-local' })}
          </Field>
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-3">
          <legend className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">Details</legend>
          <Field label="Salary range" name="salary_range" error={errors.salary_range}>
            {input('salary_range', { placeholder: 'e.g. €2,500/month', maxLength: 60 })}
          </Field>
          <Field label="Location" name="location" error={errors.location}>
            {input('location', { placeholder: 'e.g. Istanbul' })}
          </Field>
          <Field label="Work mode" name="work_mode">
            {select('work_mode', WORK_MODES, { allowEmpty: true })}
          </Field>
          <Field label="Contact name" name="contact_name" error={errors.contact_name}>
            {input('contact_name', { placeholder: 'Recruiter or referrer' })}
          </Field>
          <Field label="Contact email" name="contact_email" error={errors.contact_email} className="sm:col-span-2">
            {input('contact_email', { type: 'email', placeholder: 'name@company.com' })}
          </Field>
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Documents used
          </legend>
          <Field label="Resume / CV link" name="resume_url" error={errors.resume_url}>
            {input('resume_url', { type: 'url', placeholder: 'Google Drive, Dropbox…' })}
          </Field>
          <Field label="Cover letter link" name="cover_letter_url" error={errors.cover_letter_url}>
            {input('cover_letter_url', { type: 'url', placeholder: 'https://…' })}
          </Field>
        </fieldset>

        <Field label="Notes" name="notes" error={errors.notes}>
          <textarea
            id="notes"
            name="notes"
            rows={3}
            value={values.notes}
            onChange={handleChange}
            className="input"
            placeholder="Anything worth remembering…"
          />
        </Field>

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add application'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
