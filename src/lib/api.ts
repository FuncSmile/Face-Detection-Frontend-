// API client for Face Detection Backend
// Backend: https://github.com/FuncSmile/Facedetection_api (FastAPI, prefix: /api)

type ApiConfig = {
  baseUrl: string;
  apiKey: string | null;
};

let config: ApiConfig = {
  baseUrl: import.meta.env.PUBLIC_API_URL || 'http://localhost:8000/api',
  apiKey: import.meta.env.PUBLIC_API_KEY || null,
};

export function setApiConfig(overrides: Partial<ApiConfig>) {
  if (overrides.baseUrl !== undefined) config.baseUrl = overrides.baseUrl;
  if (overrides.apiKey !== undefined) config.apiKey = overrides.apiKey;
}

// --- Response types (matching backend schemas) ---

export type CameraStatus = 'starting' | 'online' | 'reconnecting' | 'stopped' | 'error';
export type EventType = 'VERIFIED' | 'UNKNOWN_ALERT' | 'BLACKLIST_ALERT';
export type UserStatusTag = 'REGISTERED' | 'ACTIVE' | 'VIP' | 'BLACKLIST' | 'VISITOR';

export interface CameraOut {
  id: number;
  organization_id: number | null;
  location_name: string;
  brand: string;
  source_type: 'rtsp' | 'http' | 'webcam';
  ip_address: string | null;
  port: number | null;
  username: string | null;
  device_index: number | null;
  custom_rtsp_url: string | null;
  rtsp_subtype: number;
  alert_on_unknown: boolean;
  is_active: boolean;
  is_webcam: boolean;
  display_url: string;
  created_at: string;
  status: CameraStatus;
  ai_status: string;
  ai_error: string | null;
  last_frame_at: string | null;
  last_error: string | null;
  fps: number;
  reconnects: number;
  detected_faces: number;
  stream_url: string;
  snapshot_url: string;
}

export interface CameraListResponse {
  items: CameraOut[];
  total: number;
}

export interface DetectionLogOut {
  id: number;
  organization_id: number | null;
  user_id: number | null;
  user_name: string | null;
  camera_id: number;
  camera_location: string | null;
  event_type: EventType;
  confidence_score: number;
  is_known: boolean;
  snapshot_url: string | null;
  detected_at: string;
}

export interface DetectionLogListResponse {
  items: DetectionLogOut[];
  total: number;
  skip: number;
  limit: number;
}

export interface UserOut {
  id: number;
  organization_id: number | null;
  name: string;
  role_or_status: string;
  status_tag: UserStatusTag;
  additional_info: string | null;
  metadata_json: string | null;
  embedding_count: number;
  created_at: string;
}

export interface UserListResponse {
  items: UserOut[];
  total: number;
  skip: number;
  limit: number;
}

export interface HealthResponse {
  status: 'ok' | 'degraded';
  app: string;
  version: string;
  environment: string;
  database: string;
  face_engine: string;
  face_engine_error: string | null;
  embeddings_cached: number;
  users_cached: number;
  cameras_total: number;
  cameras_online: number;
  cameras_reconnecting: number;
  organizations_total: number;
  time: string;
}

export interface DetectionStatsResponse {
  period_hours: number;
  since: string;
  total_detections: number;
  known_detections: number;
  unknown_detections: number;
  unique_users: number;
  detections_by_camera: {
    camera_id: number;
    location_name: string;
    detections: number;
    unique_users: number;
  }[];
  top_users: {
    user_id: number;
    name: string;
    detections: number;
  }[];
}

// --- Core fetch helper ---

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const url = path.startsWith('http') ? path : `${config.baseUrl}${path}`;
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (
    options.body &&
    typeof options.body === 'string' &&
    !headers['Content-Type']
  ) {
    headers['Content-Type'] = 'application/json';
  }

  if (config.apiKey) {
    headers['X-API-Key'] = config.apiKey;
  }

  const res = await fetch(url, { ...options, headers });

  // Handle 204 No Content
  if (res.status === 204) return undefined as T;

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const err = await res.json();
      if (err.detail) detail = err.detail;
    } catch {}
    throw new Error(detail);
  }

  return res.json();
}

// --- Camera API ---

export const cameraApi = {
  list: (signal?: AbortSignal) =>
    request<CameraListResponse>('/cameras', { signal }),

  get: (id: number, signal?: AbortSignal) =>
    request<CameraOut>(`/cameras/${id}`, { signal }),

  create: (data: Record<string, unknown>) =>
    request<CameraOut>('/cameras', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: number, data: Record<string, unknown>) =>
    request<CameraOut>(`/cameras/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  toggle: (id: number, is_active?: boolean) =>
    request<CameraOut>(`/cameras/${id}/toggle`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active }),
    }),

  restart: (id: number) =>
    request<CameraOut>(`/cameras/${id}/restart`, { method: 'POST' }),

  delete: (id: number) =>
    request<void>(`/cameras/${id}`, { method: 'DELETE' }),

  getStreamUrl: (id: number) =>
    `${config.baseUrl}/cameras/${id}/stream${config.apiKey ? `?api_key=${config.apiKey}` : ''}`,

  getSnapshotUrl: (id: number) =>
    `${config.baseUrl}/cameras/${id}/snapshot${config.apiKey ? `?api_key=${config.apiKey}` : ''}`,

  brands: () => request<{ items: { brand: string; source_type: string; required_fields: string[]; example: string }[] }>('/cameras/brands'),
};

// --- Detection Logs API ---

export const logApi = {
  list: (params?: {
    camera_id?: number;
    user_id?: number;
    event_type?: string;
    known?: boolean;
    start_time?: string;
    end_time?: string;
    skip?: number;
    limit?: number;
    signal?: AbortSignal;
  }) => {
    const search = new URLSearchParams();
    if (params?.camera_id) search.set('camera_id', String(params.camera_id));
    if (params?.user_id) search.set('user_id', String(params.user_id));
    if (params?.event_type) search.set('event_type', params.event_type);
    if (params?.known !== undefined) search.set('known', String(params.known));
    if (params?.start_time) search.set('start_time', params.start_time);
    if (params?.end_time) search.set('end_time', params.end_time);
    if (params?.skip !== undefined) search.set('skip', String(params.skip));
    if (params?.limit !== undefined) search.set('limit', String(params.limit));
    const qs = search.toString();
    return request<DetectionLogListResponse>(`/logs${qs ? `?${qs}` : ''}`, {
      signal: params?.signal,
    });
  },

  stats: (period_hours = 24, signal?: AbortSignal) =>
    request<DetectionStatsResponse>(`/logs/stats?period_hours=${period_hours}`, {
      signal,
    }),

  getSnapshotUrl: (logId: number) =>
    `${config.baseUrl}/logs/${logId}/snapshot${config.apiKey ? `?api_key=${config.apiKey}` : ''}`,
};

// --- Users API ---

export const userApi = {
  list: (params?: {
    search?: string;
    status_tag?: string;
    skip?: number;
    limit?: number;
    signal?: AbortSignal;
  }) => {
    const search = new URLSearchParams();
    if (params?.search) search.set('search', params.search);
    if (params?.status_tag) search.set('status_tag', params.status_tag);
    if (params?.skip !== undefined) search.set('skip', String(params.skip));
    if (params?.limit !== undefined) search.set('limit', String(params.limit));
    const qs = search.toString();
    return request<UserListResponse>(`/users${qs ? `?${qs}` : ''}`, {
      signal: params?.signal,
    });
  },

  get: (id: number, signal?: AbortSignal) =>
    request<{ id: number; name: string; role_or_status: string; status_tag: string; additional_info: string | null; embedding_count: number; created_at: string; embeddings: { id: number; pose_label: string; image_url: string | null; created_at: string }[] }>(`/users/${id}`, { signal }),
};

// --- Health API ---

export const healthApi = {
  get: (signal?: AbortSignal) =>
    request<HealthResponse>('/health', { signal }),
};