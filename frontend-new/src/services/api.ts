import {
  AgentConversation,
  AgentConversationSummary,
  AgentServerMessage,
  AttendanceLog,
  AuthUser,
  BackendConfig,
  Employee,
  EmployeeInput,
  Lang,
  UserRole,
} from '../types';

function authHeaders(token: string): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Token eskirsa (401) App foydalanuvchini login sahifasiga qaytaradi
let unauthorizedHandler: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null): void {
  unauthorizedHandler = fn;
}

async function errorFrom(res: Response, fallback: string): Promise<Error> {
  if (res.status === 401 && !res.url.includes('/api/auth/login')) {
    unauthorizedHandler?.();
  }
  try {
    const body = await res.json();
    if (typeof body?.detail === 'string') return new Error(body.detail);
    if (Array.isArray(body?.detail) && body.detail[0]?.msg) {
      return new Error(String(body.detail[0].msg));
    }
    if (typeof body?.error === 'string') return new Error(body.error);
  } catch {
    // ignore JSON error
  }
  return new Error(fallback);
}

function toRole(raw: unknown): UserRole {
  const r = String(raw ?? '').toLowerCase();
  if (r.includes('super')) return 'SUPER_ADMIN';
  if (r.includes('operator')) return 'operator';
  return 'admin';
}

// Auth endpoints matching AI_Davaktiv FastAPI backend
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
  if (!res.ok) throw await errorFrom(res, 'Email yoki parol noto‘g‘ri');
  const data = await res.json();
  return {
    id: 0,
    email,
    role: toRole(data.role),
    token: String(data.access_token || ''),
    full_name: data.full_name ? String(data.full_name) : email,
  };
}

export async function setupSuperAdminLive(apiUrl: string): Promise<void> {
  const res = await fetch(`${apiUrl}/api/auth/setup-super-admin`, { method: 'POST' });
  if (!res.ok) throw await errorFrom(res, 'Super Admin yaratib bo‘lmadi');
}

export async function createAdminLive(
  apiUrl: string,
  token: string,
  payload: { full_name: string; email: string; password: string; role: UserRole }
): Promise<void> {
  const res = await fetch(`${apiUrl}/api/auth/create-admin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await errorFrom(res, 'Administrator qo‘shib bo‘lmadi');
}

// Employees CRUD
export async function fetchLiveEmployees(apiUrl: string, token: string): Promise<Employee[]> {
  const res = await fetch(`${apiUrl}/api/employees`, { headers: authHeaders(token) });
  if (!res.ok) throw await errorFrom(res, 'Xodimlarni yuklab bo‘lmadi');
  const rows = (await res.json()) as Record<string, unknown>[];
  return rows.map((e, i) => ({
    id: Number(e.id ?? i + 1),
    full_name: String(e.full_name ?? ''),
    employee_id_number: String(e.employee_id_number ?? ''),
    position: String(e.position ?? ''),
    department: String(e.department || 'Umumiy bo‘lim'),
    phone: String(e.phone ?? ''),
    expected_arrival_time: String(e.expected_arrival_time ?? '09:00'),
    expected_departure_time: String(e.expected_departure_time ?? '18:00'),
    photo_path: e.photo_path
      ? String(e.photo_path).startsWith('http')
        ? String(e.photo_path)
        : `${apiUrl}${String(e.photo_path)}`
      : null,
    face_updated_at: e.face_updated_at ? String(e.face_updated_at) : null,
    face_update_required: Boolean(e.face_update_required),
    is_active: Boolean(e.is_active ?? true),
    created_at: String(e.created_at ?? new Date().toISOString()),
    embeddings_count: Number(e.embeddings_count ?? 0),
    quality_score: Number(e.quality_score ?? 0),
    avatar_seed: Number(e.id ?? i + 1),
  }));
}

function employeeBody(d: EmployeeInput) {
  return JSON.stringify({
    full_name: d.full_name,
    employee_id_number: d.employee_id_number.trim() || null,
    position: d.position || null,
    department: d.department.trim() || null,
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
  if (!res.ok) throw await errorFrom(res, 'Xodimni saqlab bo‘lmadi');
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
  if (!res.ok) throw await errorFrom(res, 'Xodimni yangilab bo‘lmadi');
}

export async function deleteEmployeeLive(apiUrl: string, token: string, id: number): Promise<void> {
  const res = await fetch(`${apiUrl}/api/employees/${id}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  if (!res.ok) throw await errorFrom(res, 'Xodimni o‘chirib bo‘lmadi');
}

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
  if (!res.ok) throw await errorFrom(res, 'Rasmni saqlab bo‘lmadi');
}

// Attendance logs
export async function fetchLiveAttendance(
  apiUrl: string,
  token: string,
  employees: Employee[] = [],
  daysBack = 45
): Promise<AttendanceLog[]> {
  const from = new Date();
  from.setDate(from.getDate() - daysBack);
  const dateFrom = `${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, '0')}-${String(
    from.getDate()
  ).padStart(2, '0')}`;
  const res = await fetch(`${apiUrl}/api/attendance?date_from=${dateFrom}&limit=3000`, {
    headers: authHeaders(token),
  });
  if (!res.ok) throw await errorFrom(res, 'Jurnalni yuklab bo‘lmadi');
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
    };
  });
}

export async function clearLogsLive(apiUrl: string, token: string): Promise<void> {
  const res = await fetch(`${apiUrl}/api/attendance/clear`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  if (!res.ok) throw await errorFrom(res, 'Jurnalni tozalab bo‘lmadi');
}

// Cameras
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
  if (!res.ok) throw await errorFrom(res, 'Kamerani boshqarib bo‘lmadi');
}

// AI Agent
async function agentFetch<T>(
  config: BackendConfig,
  token: string,
  path: string,
  init: RequestInit = {}
): Promise<T> {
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
  return agentFetch(config, token, '/chat', {
    method: 'POST',
    body: JSON.stringify({ message, lang }),
  });
}

export async function confirmAgentAction(
  config: BackendConfig,
  token: string,
  id: number,
  photo?: File | null
): Promise<{ ok: boolean; result: { employee_id: number; full_name: string }; message: AgentServerMessage }> {
  // Yangi xodim uchun yuz rasmi majburiy: multipart/form-data bilan yuboriladi
  const form = new FormData();
  if (photo) form.append('photo', photo, photo.name || 'face.jpg');
  const res = await fetch(`${config.apiUrl}/api/agent/actions/${id}/confirm`, {
    method: 'POST',
    headers: authHeaders(token),
    body: form,
  });
  if (!res.ok) throw await errorFrom(res, `Agent xatosi (${res.status})`);
  return res.json();
}

export function stopAgent(config: BackendConfig, token: string): Promise<{ ok: boolean }> {
  return agentFetch(config, token, '/stop', { method: 'POST' });
}

export async function listAgentConversations(
  config: BackendConfig,
  token: string
): Promise<AgentConversationSummary[]> {
  const data = await agentFetch<{ conversations: AgentConversationSummary[] }>(config, token, '/conversations');
  return data.conversations;
}

export function openAgentConversation(
  config: BackendConfig,
  token: string,
  id: number
): Promise<AgentConversation> {
  return agentFetch(config, token, `/conversations/${id}/open`, { method: 'POST' });
}

export function renameAgentConversation(
  config: BackendConfig,
  token: string,
  id: number,
  title: string
): Promise<{ ok: boolean; title: string }> {
  return agentFetch(config, token, `/conversations/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ title }),
  });
}

export function deleteAgentConversation(
  config: BackendConfig,
  token: string,
  id: number
): Promise<{ ok: boolean; was_current: boolean }> {
  return agentFetch(config, token, `/conversations/${id}`, { method: 'DELETE' });
}

// Agent tayyorlagan Excel/CSV faylini token bilan yuklab olish
export async function downloadAgentFile(
  config: BackendConfig,
  token: string,
  url: string,
  name: string
): Promise<void> {
  const full = url.startsWith('http') ? url : `${config.apiUrl}${url}`;
  const res = await fetch(full, { headers: authHeaders(token) });
  if (!res.ok) throw await errorFrom(res, 'Faylni yuklab bo‘lmadi');
  const blob = await res.blob();
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export function cancelAgentAction(
  config: BackendConfig,
  token: string,
  id: number
): Promise<{ ok: boolean; message: AgentServerMessage }> {
  return agentFetch(config, token, `/actions/${id}/cancel`, { method: 'POST' });
}
