const STORAGE_KEY_URL = 'sentravision_api_base_url';
const STORAGE_KEY_API_KEY = 'sentravision_api_key';

const envBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const envApiKey = (import.meta.env.VITE_API_KEY || '').trim();

export function getApiConfig() {
  const baseUrl = (localStorage.getItem(STORAGE_KEY_URL) ?? envBaseUrl).trim().replace(/\/+$/, '');
  const apiKey = (localStorage.getItem(STORAGE_KEY_API_KEY) ?? envApiKey).trim();
  return { baseUrl, apiKey };
}

export function setApiConfig({ baseUrl, apiKey }) {
  const cleanUrl = (baseUrl || '').trim().replace(/\/+$/, '');
  const cleanKey = (apiKey || '').trim();
  if (cleanUrl === envBaseUrl) {
    localStorage.removeItem(STORAGE_KEY_URL);
  } else {
    localStorage.setItem(STORAGE_KEY_URL, cleanUrl);
  }
  if (cleanKey === envApiKey) {
    localStorage.removeItem(STORAGE_KEY_API_KEY);
  } else {
    localStorage.setItem(STORAGE_KEY_API_KEY, cleanKey);
  }
}

export function buildMediaUrl(path) {
  if (!path) return '';
  const { baseUrl, apiKey } = getApiConfig();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${baseUrl}${normalizedPath}`;
  if (!apiKey) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}api_key=${encodeURIComponent(apiKey)}`;
}

async function request(path, options = {}) {
  const { baseUrl, apiKey } = getApiConfig();
  const url = `${baseUrl}${path}`;
  const headers = new Headers(options.headers || {});

  if (apiKey) {
    headers.set('X-API-Key', apiKey);
  }

  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => '');

  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    if (data && typeof data === 'object') {
      if (typeof data.detail === 'string') {
        message = data.detail;
      } else if (data.detail && typeof data.detail === 'object') {
        const parts = [];
        if (data.detail.message) parts.push(data.detail.message);
        if (Array.isArray(data.detail.errors)) parts.push(...data.detail.errors);
        message = parts.join(' — ') || JSON.stringify(data.detail);
      } else if (Array.isArray(data.detail)) {
        message = data.detail.map((err) => err.msg || JSON.stringify(err)).join('; ');
      }
    } else if (typeof data === 'string' && data.trim()) {
      message = data.trim();
    }
    const error = new Error(message);
    error.status = response.status;
    error.payload = data;
    throw error;
  }

  return data;
}

export const api = {
  getHealth: () => request('/api/health'),

  // Cameras
  listCameras: (organizationId = null) => {
    const query = organizationId ? `?organization_id=${organizationId}` : '';
    return request(`/api/cameras${query}`);
  },
  listBrands: () => request('/api/cameras/brands'),
  testCameraConnection: (payload) =>
    request('/api/cameras/test-connection', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  createCamera: (payload) =>
    request('/api/cameras', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  toggleCamera: (cameraId, isActive = null) =>
    request(`/api/cameras/${cameraId}/toggle`, {
      method: 'PATCH',
      body: JSON.stringify(isActive === null ? {} : { is_active: isActive }),
    }),
  restartCamera: (cameraId) =>
    request(`/api/cameras/${cameraId}/restart`, {
      method: 'POST',
    }),
  deleteCamera: (cameraId) =>
    request(`/api/cameras/${cameraId}`, {
      method: 'DELETE',
    }),

  // Users
  listUsers: ({ search = '', organizationId = null, limit = 100 } = {}) => {
    const params = new URLSearchParams();
    params.set('limit', String(limit));
    if (search.trim()) params.set('search', search.trim());
    if (organizationId) params.set('organization_id', String(organizationId));
    return request(`/api/users?${params.toString()}`);
  },
  getUser: (userId) => request(`/api/users/${userId}`),
  registerUser: (formData) =>
    request('/api/users/register', {
      method: 'POST',
      body: formData,
    }),
  deleteUser: (userId) =>
    request(`/api/users/${userId}`, {
      method: 'DELETE',
    }),

  // Logs & Stats
  listLogs: ({ cameraId = null, organizationId = null, limit = 15, skip = 0 } = {}) => {
    const params = new URLSearchParams();
    params.set('limit', String(limit));
    params.set('skip', String(skip));
    if (cameraId) params.set('camera_id', String(cameraId));
    if (organizationId) params.set('organization_id', String(organizationId));
    return request(`/api/logs?${params.toString()}`);
  },
  getStats: (periodHours = 24, organizationId = null) => {
    const params = new URLSearchParams();
    params.set('period_hours', String(periodHours));
    if (organizationId) params.set('organization_id', String(organizationId));
    return request(`/api/logs/stats?${params.toString()}`);
  },

  // Organizations
  listOrganizations: (category = null) => {
    const params = new URLSearchParams();
    params.set('limit', '100');
    if (category) params.set('category', category);
    return request(`/api/organizations?${params.toString()}`);
  },
  createOrganization: (payload) =>
    request('/api/organizations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateOrganization: (orgId, payload) =>
    request(`/api/organizations/${orgId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteOrganization: (orgId) =>
    request(`/api/organizations/${orgId}`, {
      method: 'DELETE',
    }),
};
