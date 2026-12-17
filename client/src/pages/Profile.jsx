import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { ErrorBanner } from '../components/Feedback';
import { formatDate } from '../utils/format';

function Section({ title, description, children }) {
  return (
    <section className="card grid gap-6 p-6 md:grid-cols-3">
      <div>
        <h2 className="font-semibold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      <div className="md:col-span-2">{children}</div>
    </section>
  );
}

function FieldError({ message }) {
  return message ? <p className="mt-1 text-xs text-rose-600">{message}</p> : null;
}

function ProfileForm() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ full_name: user.full_name, weekly_goal: user.weekly_goal });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setStatus('saving');
    setErrors({});
    try {
      const data = await api.updateProfile({ ...form, weekly_goal: Number(form.weekly_goal) });
      setUser(data.user);
      setStatus('saved');
    } catch (err) {
      setErrors(err.details || { form: err.message });
      setStatus('');
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <ErrorBanner message={errors.form} />
      <div>
        <label htmlFor="full_name" className="label">Full name</label>
        <input id="full_name" className="input" value={form.full_name}
          onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
        <FieldError message={errors.full_name} />
      </div>
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" className="input bg-slate-50 text-slate-500" value={user.email} disabled />
        <p className="mt-1 text-xs text-slate-500">Member since {formatDate(user.created_at)}</p>
      </div>
      <div>
        <label htmlFor="weekly_goal" className="label">Weekly application goal</label>
        <input id="weekly_goal" type="number" min={0} max={100} className="input w-32" value={form.weekly_goal}
          onChange={(e) => setForm({ ...form, weekly_goal: e.target.value })} />
        <p className="mt-1 text-xs text-slate-500">Shown as a progress bar on your dashboard.</p>
        <FieldError message={errors.weekly_goal} />
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" className="btn-primary" disabled={status === 'saving'}>
          {status === 'saving' ? 'Saving…' : 'Save profile'}
        </button>
        {status === 'saved' && <span className="text-sm text-emerald-600">Saved ✓</span>}
      </div>
    </form>
  );
}

function PasswordForm() {
  const empty = { current_password: '', new_password: '', confirm: '' };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (form.new_password !== form.confirm) return setErrors({ confirm: 'Passwords do not match' });
    if (form.new_password.length < 8) return setErrors({ new_password: 'At least 8 characters' });
    setStatus('saving');
    setErrors({});
    try {
      await api.changePassword({ current_password: form.current_password, new_password: form.new_password });
      setForm(empty);
      setStatus('saved');
    } catch (err) {
      setErrors(err.details || { form: err.message });
      setStatus('');
    }
  };

  const field = (name, label, autoComplete) => (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <input id={name} type="password" autoComplete={autoComplete} className="input" value={form[name]}
        onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
      <FieldError message={errors[name]} />
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-4">
      <ErrorBanner message={errors.form} />
      {field('current_password', 'Current password', 'current-password')}
      {field('new_password', 'New password', 'new-password')}
      {field('confirm', 'Confirm new password', 'new-password')}
      <div className="flex items-center gap-3">
        <button type="submit" className="btn-primary" disabled={status === 'saving'}>Change password</button>
        {status === 'saved' && <span className="text-sm text-emerald-600">Password changed ✓</span>}
      </div>
    </form>
  );
}

function DeleteAccount() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.deleteAccount({ password });
      setUser(null);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.details?.password || err.message);
    }
  };

  if (!open) {
    return (
      <button type="button" className="btn-secondary text-rose-600 hover:bg-rose-50" onClick={() => setOpen(true)}>
        Delete my account…
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border border-rose-200 bg-rose-50/50 p-4">
      <p className="text-sm text-rose-800">
        This permanently deletes your account and all of your applications. It cannot be undone.
      </p>
      <label htmlFor="delete_password" className="label">Type your password to confirm</label>
      <input id="delete_password" type="password" className="input" value={password}
        onChange={(e) => setPassword(e.target.value)} />
      {error && <p className="text-xs text-rose-600">{error}</p>}
      <div className="flex gap-2">
        <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
        <button type="submit" className="btn-danger" disabled={!password}>Delete account forever</button>
      </div>
    </form>
  );
}

export default function Profile() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Profile</h1>
        <p className="text-slate-500">Account settings and your application goal.</p>
      </div>
      <Section title="Personal details" description="Your name and weekly target.">
        <ProfileForm />
      </Section>
      <Section title="Password" description="Use at least 8 characters.">
        <PasswordForm />
      </Section>
      <Section title="Danger zone" description="Remove your account and data.">
        <DeleteAccount />
      </Section>
    </div>
  );
}
