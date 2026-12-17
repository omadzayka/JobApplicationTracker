import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from './AuthLayout';
import { ErrorBanner } from '../components/Feedback';
import { useAuth } from '../context/AuthContext';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(form) {
  const errors = {};
  if (form.full_name.trim().length < 2) errors.full_name = 'Name must be at least 2 characters';
  if (!EMAIL_RE.test(form.email.trim())) errors.email = 'Enter a valid email address';
  if (form.password.length < 8) errors.password = 'Password must be at least 8 characters';
  if (form.confirm !== form.password) errors.confirm = 'Passwords do not match';
  return errors;
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validate(form);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;

    setSubmitting(true);
    setError('');
    try {
      const { full_name, email, password } = form;
      await register({ full_name, email, password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrors(err.details || {});
      setError(err.message);
      setSubmitting(false);
    }
  };

  const field = (name, label, type, autoComplete) => (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <input
        id={name} name={name} type={type} autoComplete={autoComplete}
        value={form[name]} onChange={onChange}
        className={`input ${errors[name] ? 'input-error' : ''}`}
        aria-invalid={Boolean(errors[name])}
      />
      {errors[name] && <p className="mt-1 text-xs text-rose-600">{errors[name]}</p>}
    </div>
  );

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Free, and it takes 30 seconds."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-ink underline">Log in</Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <ErrorBanner message={error} />
        {field('full_name', 'Full name', 'text', 'name')}
        {field('email', 'Email', 'email', 'email')}
        {field('password', 'Password', 'password', 'new-password')}
        {field('confirm', 'Confirm password', 'password', 'new-password')}
        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  );
}
