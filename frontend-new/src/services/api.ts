import {
  AgentConversation,
  AgentServerMessage,
  AttendanceLog,
  AuthUser,
  BackendConfig,
  Employee,
  Lang,
  UserRole,
} from '../types';

export const ORG_NAME = 'DavAktiv';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function authHeaders(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}

async function errorFrom(res: Response, fallback: string): Promise<ApiError> {
  const body = await res.json().catch(() => ({}));
  let msg = fallback;
  if (typeof body?.detail === 'string') msg = body.detail;
  else if (Array.isArray(body?.detail) && body.detail[0]?.msg) msg = String(body.detail[0].msg);
  else if (typeof body?.error === 'string') msg = body.error;
  return new ApiError(msg, res.status);
}

function toRole(raw: unknown): UserRole {
  const r = String(raw ?? '').toLowerCase();
  if (r.includes('super')) return 'SUPER_ADMIN';
  if (r.includes('operator')) return 'operator';
  return 'admin';
}

// ── Autentifikatsiya ─────────────────────────────────────────────────────────

export async function loginLiveBackend(
  apiUrl: string,
  email: string,
  password: string
): Promise<AuthUser> {
  const res = await fetch(`${apiUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw await errorFrom(res, 'Kirish amalga oshmadi');
  const data = await res.json();
  return {
    id: 0,
    email,
    role: toRole(data.role),
    token: data.access_token ?? '',
    full_name: data.full_name ?? email,
  };
}

// Backend super-adminni .env dagi SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD dan yaratadi.
export async function setupSuperAdminLive(apiUrl: string): Promise<void> {
  const res = await fetch(`${apiUrl}/api/auth/setup-super-admin`, { method: 'POST' });
  if (!res.ok) throw await errorFrom(res, 'Super-admin yaratib bo\'lmadi');
}

export async function createAdminLive(
  config: BackendConfig,
  token: string,
  email: string,
  password: string,
  role: UserRole
): Promise<void> {
  const res = await fetch(`${config.apiUrl}/api/auth/create-admin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify({
      full_name: email.split('@')[0],
      email,
      password,
      role: role === 'operator' ? 'operator' : 'admin',
    }),
  });
  if (!res.ok) throw await errorFrom(res, 'Admin yaratib bo\'lmadi');
}

// ── Xodimlar ─────────────────────────────────────────────────────────────────

function mapEmployee(e: Record<string, unknown>, apiUrl: string, idx: number): Employee {
  const photo = e.photo_path ? String(e.photo_path) : null;
  return {
    id: Number(e.id),
    full_name: String(e.full_name ?? ''),
    employee_id_number: String(e.employee_id_number ?? ''),
    position: String(e.position ?? ''),
    department: ORG_NAME,
    phone: String(e.phone ?? ''),
    expected_arrival_time: String(e.expected_arrival_time ?? '09:00'),
    expected_departure_time: String(e.expected_departure_time ?? '18:00'),
    photo_path: photo ? (photo.startsWith('http') ? photo : `${apiUrl}${photo}`) : null,
    face_updated_at: e.face_updated_at ? String(e.face_updated_at) : null,
    face_update_required: Boolean(e.face_update_required),
    is_active: e.is_active !== false,
    created_at: String(e.created_at ?? ''),
    embeddings_count: Number(e.embeddings_count ?? 0),
    quality_score: Number(e.quality_score ?? 0),
    avatar_seed: Number(e.id ?? idx + 1),
  };
}

export async function fetchLiveEmployees(apiUrl: string, token: string): Promise<Employee[]> {
  const res = await fetch(`${apiUrl}/api/employees`, { headers: authHeaders(token) });
  if (!res.ok) throw await errorFrom(res, 'Xodimlarni yuklab bo\'lmadi');
  const rows = (await res.json()) as Record<string, unknown>[];
  return rows.map((e, i) => mapEmployee(e, apiUrl, i));
}

export interface EmployeeInput {
  full_name: string;
  employee_id_number: string;
  position: string;
  phone: string;
  expected_arrival_time: string;
  expected_departure_time: string;
}

function employeeBody(d: EmployeeInput) {
  return JSON.stringify({
    full_name: d.full_name,
    employee_id_number: d.employee_id_number.trim() || null, // bo'sh qiymat unique cheklovga tushmasin
    position: d.position || null,
    phone: d.phone || null,
    expected_arrival_time: d.expected_arrival_time || '09:00',
    expected_departure_time: d.expected_departure_time || '18:00',
  });
}

export async function createEmployeeLive(
  apiUrl: string,
  token: string,
  data: EmployeeInput
): Promise<number> {
  const res = await fetch(`${apiUrl}/api/employees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: employeeBody(data),
  });
  if (!res.ok) throw await errorFrom(res, 'Xodimni saqlab bo\'lmadi');
  return Number((await res.json()).id);
}

export async function updateEmployeeLive(
  apiUrl: string,
  token: string,
  id: number,
  data: EmployeeInput
): Promise<void> {
  const res = await fetch(`${apiUrl}/api/employees/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: employeeBody(data),
  });
  if (!res.ok) throw await errorFrom(res, 'Xodimni yangilab bo\'lmadi');
}

export async function deleteEmployeeLive(apiUrl: string, token: string, id: number): Promise<void> {
  const res = await fetch(`${apiUrl}/api/employees/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  if (!res.ok) throw await errorFrom(res, 'Xodimni o\'chirib bo\'lmadi');
}

/** source: data URL (kameradan/fayldan) yoki http(s) manzil (begona rasmidan xodim qilishda). */
export async function uploadEmployeePhoto(
  apiUrl: string,
  token: string,
  id: number,
  source: string
): Promise<void> {
  const blob = await (await fetch(source)).blob();
  const ext = blob.type === 'image/png' ? 'png' : 'jpg';
  const form = new FormData();
  form.append('file', blob, `face.${ext}`);
  const res = await fetch(`${apiUrl}/api/employees/${id}/photo`, {
    method: 'POST',
    headers: authHeaders(token),
    body: form,
  });
  if (!res.ok) throw await errorFrom(res, 'Rasmni saqlab bo\'lmadi (yuz topilmadi)');
}

// ── Davomat ──────────────────────────────────────────────────────────────────

export async function fetchLiveAttendance(
  apiUrl: string,
  token: string,
  employees: Employee[] = [],
  daysBack = 45
): Promise<AttendanceLog[]> {
  const from = new Date();
  from.setDate(from.getDate() - daysBack);
  const dateFrom = `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, '0')}-${String(from.getDate()).padStart(2, '0')}`;
  const res = await fetch(`${apiUrl}/api/attendance?date_from=${dateFrom}&limit=3000`, {
    headers: authHeaders(token),
  });
  if (!res.ok) throw await errorFrom(res, 'Jurnalni yuklab bo\'lmadi');
  const rows = (await res.json()) as Record<string, unknown>[];
  const idNumbers = new Map(employees.map((e) => [e.id, e.employee_id_number]));

  return rows.map((r, idx) => {
    const known = Boolean(r.is_known) && r.employee_id != null;
    const empId = r.employee_id != null ? Number(r.employee_id) : null;
    const snap = r.snapshot_path ? String(r.snapshot_path) : null;
    const frame = r.frame_path ? String(r.frame_path) : null;
    const dir = String(r.direction ?? '').toLowerCase();
    return {
      id: Number(r.id ?? idx + 1),
      employee_id: empId,
      employee_name: known && r.full_name ? String(r.full_name) : null,
      employee_position: known && r.position ? String(r.position) : null,
      employee_id_number: empId != null ? idNumbers.get(empId) || null : null,
      is_known: known,
      camera_id: r.camera_id === 'cam_out' ? 'cam_out' : 'cam_in',
      direction: dir === 'out' ? 'OUT' : 'IN',
      status: r.status === 'late' || r.status === 'early_leave' ? r.status : 'on_time',
      confidence: Number(r.confidence ?? 0),
      snapshot_path: snap ? (snap.startsWith('http') ? snap : `${apiUrl}${snap}`) : null,
      frame_path: frame ? (frame.startsWith('http') ? frame : `${apiUrl}${frame}`) : null,
      bbox:
        Array.isArray(r.bbox) && r.bbox.length === 4
          ? (r.bbox as [number, number, number, number])
          : [0, 0, 0, 0],
      timestamp: String(r.timestamp ?? new Date().toISOString()),
      avatar_seed: Number(empId ?? 90 + idx),
    } as AttendanceLog;
  });
}

export async function clearLogsLive(apiUrl: string, token: string): Promise<void> {
  const res = await fetch(`${apiUrl}/api/attendance/clear`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  if (!res.ok) throw await errorFrom(res, 'Jurnalni tozalab bo\'lmadi');
}

// ── Kamera ───────────────────────────────────────────────────────────────────

export async function fetchCameraRunning(apiUrl: string): Promise<boolean | null> {
  try {
    const res = await fetch(`${apiUrl}/api/camera/status`);
    if (!res.ok) return null;
    return Boolean((await res.json()).is_running);
  } catch {
    return null;
  }
}

export async function setCamerasLive(apiUrl: string, token: string, run: boolean): Promise<void> {
  const res = await fetch(`${apiUrl}/api/camera/${run ? 'start' : 'stop'}`, {
    method: 'POST',
    headers: authHeaders(token),
  });
  if (!res.ok) throw await errorFrom(res, 'Kamerani boshqarib bo\'lmadi');
}

// ── AI agent ─────────────────────────────────────────────────────────────────

// ── AI agent (suhbat serverda saqlanadi) ───────────────────────────────────

async function agentFetch<T>(config: BackendConfig, token: string, path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${config.apiUrl}/api/agent${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...authHeaders(token), ...(init.headers || {}) },
  });
  if (!res.ok) throw await errorFrom(res, `Agent xatosi (${res.status})`);
  return res.json();
}

export function getAgentConversation(config: BackendConfig, token: string): Promise<AgentConversation> {
  return agentFetch(config, token, '/conversation');
}

export function newAgentConversation(config: BackendConfig, token: string): Promise<AgentConversation> {
  return agentFetch(config, token, '/conversation/new', { method: 'POST' });
}

export function askAgentChat(
  config: BackendConfig,
  token: string,
  message: string,
  lang: Lang
): Promise<{ reply: string; message: AgentServerMessage }> {
  return agentFetch(config, token, '/chat', { method: 'POST', body: JSON.stringify({ message, lang }) });
}

export function confirmAgentAction(
  config: BackendConfig,
  token: string,
  id: number
): Promise<{ ok: boolean; result: { employee_id: number; full_name: string }; message: AgentServerMessage }> {
  return agentFetch(config, token, `/actions/${id}/confirm`, { method: 'POST' });
}

export function cancelAgentAction(
  config: BackendConfig,
  token: string,
  id: number
): Promise<{ ok: boolean; message: AgentServerMessage }> {
  return agentFetch(config, token, `/actions/${id}/cancel`, { method: 'POST' });
}

export async function downloadAgentFile(config: BackendConfig, token: string, url: string, name: string): Promise<void> {
  const res = await fetch(`${config.apiUrl}${url}`, { headers: authHeaders(token) });
  if (!res.ok) throw await errorFrom(res, 'Faylni yuklab bo\'lmadi');
  const blob = await res.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
