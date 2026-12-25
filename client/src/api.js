// Every call to the backend goes through this file.
const TOKEN_KEY = 'haastil-token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const saveToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// Carries the server's message, plus one message per form field if there are any.
export class ApiError extends Error {
  constructor(status, message, errors = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

async function request(method, path, body) {
  const token = getToken();

  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }

  // If Express is not running, Vite answers with an empty page instead of JSON.
  const data = await res.json().catch(() => null);
  if (!data) {
    throw new ApiError(res.status, 'The server is not responding. Please try again.');
  }

  if (!res.ok) {
    // Our token was refused, so tell AuthContext to log the user out.
    if (res.status === 401 && token) {
      window.dispatchEvent(new Event('session-expired'));
    }
    throw new ApiError(res.status, data.message, data.errors);
  }

  return data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
};
