const API_BASE = '/api/v1';

class ApiError extends Error {
  constructor(message, status, data = {}) {
    super(message);
    this.status = status;
    this.code = data.code || 'API_ERROR';
    this.data = data;
  }
}

let onSessionExpiredCallback = null;

export function setSessionExpiredHandler(fn) {
  onSessionExpiredCallback = fn;
}

export async function apiRequest(endpoint, options = {}) {
  const { method = 'GET', body, isFormData = false, headers = {} } = options;

  const config = {
    method,
    credentials: 'include',
    headers: { ...headers },
  };

  if (body !== undefined) {
    if (isFormData) {
      config.body = body;
    } else {
      config.headers['Content-Type'] = 'application/json';
      config.body = JSON.stringify(body);
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, config);
  } catch {
    throw new ApiError(
      'Unable to reach the server. Please check your network connection and ensure the backend is running.',
      0,
      { code: 'NETWORK_ERROR' }
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : {};

  if (!response.ok) {
    if (
      response.status === 401 &&
      (data.code === 'SESSION_EXPIRED' || data.code === 'INVALID_TOKEN') &&
      onSessionExpiredCallback
    ) {
      onSessionExpiredCallback(data.message);
    }
    throw new ApiError(
      data.message || 'An unexpected error occurred.',
      response.status,
      data
    );
  }

  return data;
}

export const api = {
  get: (url) => apiRequest(url, { method: 'GET' }),
  post: (url, body) => apiRequest(url, { method: 'POST', body }),
  put: (url, body) => apiRequest(url, { method: 'PUT', body }),
  patch: (url, body) => apiRequest(url, { method: 'PATCH', body }),
  delete: (url) => apiRequest(url, { method: 'DELETE' }),
  upload: (url, formData) => apiRequest(url, { method: 'POST', body: formData, isFormData: true }),
};

export { ApiError };
