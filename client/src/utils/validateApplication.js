// Client-side validation for the Add/Edit form. Gives instant feedback before
// the request is sent. The server validates again (never trust the client).

const URL_RE = /^https?:\/\/\S+$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateApplication(values) {
  const errors = {};
  if (!values.company_name?.trim()) errors.company_name = 'Company name is required';
  if (!values.job_title?.trim()) errors.job_title = 'Job title is required';

  for (const field of ['job_url', 'resume_url', 'cover_letter_url']) {
    const v = values[field]?.trim();
    if (v && !URL_RE.test(v)) errors[field] = 'Must start with http:// or https://';
  }

  const email = values.contact_email?.trim();
  if (email && !EMAIL_RE.test(email)) errors.contact_email = 'Enter a valid email address';

  if (values.company_name?.length > 120) errors.company_name = 'Maximum 120 characters';
  if (values.job_title?.length > 120) errors.job_title = 'Maximum 120 characters';
  if (values.salary_range?.length > 60) errors.salary_range = 'Maximum 60 characters';

  return errors;
}
