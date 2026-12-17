// One place for every call to the backend. Components never call fetch()
// directly; they use these functions, so changing a URL means one edit here.

/** Error thrown for any non-2xx response. `details` holds per-field messages. */
export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details || {};
  }
}

async function request(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'include', // send the login cookie
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Is the API running?');
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error || 'Request failed', data.details);
  return data;
}

/** Builds "?a=1&b=2", skipping empty values. */
function toQuery(params = {}) {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  ).toString();
  return qs ? `?${qs}` : '';
}

export const api = {
  // Auth
  me: () => request('/auth/me'),
  login: (data) => request('/auth/login', { method: 'POST', body: data }),
  register: (data) => request('/auth/register', { method: 'POST', body: data }),
  logout: () => request('/auth/logout', { method: 'POST' }),

  // Profile
  updateProfile: (data) => request('/users/me', { method: 'PATCH', body: data }),
  changePassword: (data) => request('/users/me/password', { method: 'PUT', body: data }),
  deleteAccount: (data) => request('/users/me', { method: 'DELETE', body: data }),

  // Applications
  listApplications: (params) => request(`/applications${toQuery(params)}`),
  getApplication: (id) => request(`/applications/${id}`),
  createApplication: (data) => request('/applications', { method: 'POST', body: data }),
  updateApplication: (id, data) => request(`/applications/${id}`, { method: 'PATCH', body: data }),
  deleteApplication: (id) => request(`/applications/${id}`, { method: 'DELETE' }),

  // Dashboard
  stats: () => request('/stats'),
};
