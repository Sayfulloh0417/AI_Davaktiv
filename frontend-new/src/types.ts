export type Lang = 'uz' | 'ru' | 'en';
export type Theme = 'light' | 'dark';
export type UserRole = 'SUPER_ADMIN' | 'admin' | 'operator';

export type NavTab =
  | 'dashboard'
  | 'employees'
  | 'attendance'
  | 'reports'
  | 'cameras'
  | 'settings'
  | 'help';

export type AttendanceStatus = 'on_time' | 'late' | 'early_leave';
export type DayStatus = AttendanceStatus | 'absent';
export type Direction = 'IN' | 'OUT';
export type CameraId = 'cam_in' | 'cam_out';

export interface AuthUser {
  id: number;
  email: string;
  role: UserRole;
  token: string;
  full_name?: string;
}

export interface Employee {
  id: number;
  full_name: string;
  employee_id_number: string;
  position: string;
  department: string;
  phone: string;
  expected_arrival_time: string;
  expected_departure_time: string;
  photo_path: string | null;
  face_updated_at: string | null;
  face_update_required: boolean;
  is_active: boolean;
  created_at: string;
  embeddings_count: number;
  quality_score: number;
  avatar_seed: number;
}

export interface AttendanceLog {
  id: number;
  employee_id: number | null;
  employee_name: string | null;
  employee_position: string | null;
  employee_id_number: string | null;
  is_known: boolean;
  camera_id: CameraId;
  direction: Direction;
  status: AttendanceStatus;
  confidence: number;
  snapshot_path: string | null;
  frame_path: string | null;
  bbox: [number, number, number, number];
  timestamp: string;
  avatar_seed: number;
}

export interface TodayEmployeeRow {
  employee: Employee;
  first_in: AttendanceLog | null;
  last_out: AttendanceLog | null;
  day_status: DayStatus;
}

export interface CameraInfo {
  id: CameraId;
  name_uz: string;
  name_ru: string;
  name_en: string;
  direction: Direction;
  rtsp_url: string;
  connected: boolean;
  running: boolean;
  fps: number;
  resolution: string;
  detections_today: number;
  last_event_at: string | null;
}

export interface BackendConfig {
  mode: 'demo' | 'live';
  apiUrl: string;
  wsUrl: string;
  matchThreshold: number;
  cooldownSec: number;
  botLang: Lang;
  telegramEnabled: boolean;
}

export interface AgentAction {
  id: number;
  action: 'add_employee' | 'update_employee' | 'delete_employee';
  summary: string;
  status: 'pending' | 'done' | 'cancelled' | 'failed' | 'expired';
  payload?: {
    full_name?: string;
    position?: string;
    department?: string;
    employee_id_number?: string;
    phone?: string;
    expected_arrival_time?: string;
    expected_departure_time?: string;
    employee_id?: number;
  };
  result?: { employee_id?: number; full_name?: string; error?: string; photo?: boolean } | null;
}

export interface AgentFile {
  name: string;
  url: string;
  title: string;
  csvContent?: string;
}

export interface AgentServerMessage {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  created_at: string | null;
  actions?: AgentAction[];
  files?: AgentFile[];
  error?: boolean;
  stopped?: boolean;
  done_action?: { id: number; action: string; employee_id: number; full_name: string };
}

export interface AgentConversationSummary {
  id: number;
  title: string;
  current: boolean;
  messages: number;
  updated_at: string | null;
}

export interface AgentConversation {
  conversation_id: number;
  created_at: string | null;
  messages: AgentServerMessage[];
  can_write: boolean;
}

export interface EmployeeInput {
  full_name: string;
  employee_id_number: string;
  position: string;
  department: string;
  phone: string;
  expected_arrival_time: string;
  expected_departure_time: string;
}

export interface AppNotice {
  text: string;
  ok: boolean;
}
