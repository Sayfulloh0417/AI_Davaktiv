import { AttendanceLog, BackendConfig, CameraInfo, Employee } from '../types';
import { API_URL, DEFAULT_MODE, WS_URL } from '../config';

export const ASSET_CAM_IN = '/src/assets/images/cam_entry_lobby_1797623462365.jpg';
export const ASSET_CAM_OUT = '/src/assets/images/cam_exit_corridor_1797623461277.jpg';
export const ASSET_AVATAR_1 = '/src/assets/images/avatar_emp_1_1797623461135.jpg';
export const ASSET_AVATAR_2 = '/src/assets/images/avatar_emp_2_1797623462000.jpg';
export const ASSET_AVATAR_3 = '/src/assets/images/avatar_emp_3_1797623461702.jpg';
export const ASSET_AVATAR_4 = '/src/assets/images/avatar_emp_4_1797623461991.jpg';
export const SPRITES_IN_MALE = [
  '/src/assets/images/sp_in_male_0.png',
  '/src/assets/images/sp_in_male_1.png',
  '/src/assets/images/sp_in_male_2.png',
  '/src/assets/images/sp_in_male_3.png',
];
export const SPRITES_IN_FEMALE = [
  '/src/assets/images/sp_in_female_0.png',
  '/src/assets/images/sp_in_female_1.png',
  '/src/assets/images/sp_in_female_2.png',
  '/src/assets/images/sp_in_female_3.png',
];
export const SPRITES_OUT_MALE = [
  '/src/assets/images/sp_out_male_0.png',
  '/src/assets/images/sp_out_male_1.png',
  '/src/assets/images/sp_out_male_2.png',
  '/src/assets/images/sp_out_male_3.png',
];
export const SPRITES_OUT_FEMALE = [
  '/src/assets/images/sp_out_female_0.png',
  '/src/assets/images/sp_out_female_1.png',
  '/src/assets/images/sp_out_female_2.png',
  '/src/assets/images/sp_out_female_3.png',
];
export const SPRITES_VISITOR_MALE = [
  '/src/assets/images/sp_visitor_male_0.png',
  '/src/assets/images/sp_visitor_male_1.png',
  '/src/assets/images/sp_visitor_male_2.png',
  '/src/assets/images/sp_visitor_male_3.png',
];
export const ASSET_CUTOUT_IN_MALE = SPRITES_IN_MALE[0];
export const ASSET_CUTOUT_IN_FEMALE = SPRITES_IN_FEMALE[0];

export const DEFAULT_CONFIG: BackendConfig = {
  mode: DEFAULT_MODE,
  apiUrl: API_URL,
  wsUrl: WS_URL,
  matchThreshold: 0.45,
  cooldownSec: 180,
  botLang: 'uz',
  telegramEnabled: true,
};

export const INITIAL_CAMERAS: CameraInfo[] = [
  {
    id: 'cam_in',
    name_uz: 'Kirish kamerasi',
    name_ru: 'Камера входа',
    name_en: 'Entry Camera',
    direction: 'IN',
    rtsp_url: 'rtsp://192.168.30.83:554/Streaming/Channels/101',
    connected: true,
    running: true,
    fps: 25,
    resolution: '1920×1080',
    detections_today: 0,
    last_event_at: null,
  },
  {
    id: 'cam_out',
    name_uz: 'Chiqish kamerasi',
    name_ru: 'Камера выхода',
    name_en: 'Exit Camera',
    direction: 'OUT',
    rtsp_url: 'rtsp://192.168.30.81:554/Streaming/Channels/101',
    connected: true,
    running: true,
    fps: 25,
    resolution: '1920×1080',
    detections_today: 0,
    last_event_at: null,
  },
];

export const INITIAL_EMPLOYEES: Employee[] = [
  {
    id: 1,
    full_name: 'Sardorbek Xolmatov',
    employee_id_number: 'DA-001',
    position: 'Axborot tizimlari rahbari',
    department: 'Raqamli rivojlanish',
    phone: '+998 90 412 18 01',
    expected_arrival_time: '09:00',
    expected_departure_time: '18:00',
    photo_path: ASSET_AVATAR_1,
    face_updated_at: '2026-11-12T09:15:00Z',
    face_update_required: false,
    is_active: true,
    created_at: '2025-03-10T08:00:00Z',
    embeddings_count: 5,
    quality_score: 0.97,
    avatar_seed: 1,
  },
  {
    id: 2,
    full_name: 'Malika Rahimova',
    employee_id_number: 'DA-002',
    position: 'Bosh moliyaviy tahlilchi',
    department: 'Moliya va rejalashtirish',
    phone: '+998 91 530 44 12',
    expected_arrival_time: '09:00',
    expected_departure_time: '18:00',
    photo_path: ASSET_AVATAR_2,
    face_updated_at: '2025-12-02T10:30:00Z',
    face_update_required: false,
    is_active: true,
    created_at: '2025-02-01T08:00:00Z',
    embeddings_count: 4,
    quality_score: 0.96,
    avatar_seed: 2,
  },
  {
    id: 3,
    full_name: 'Javohir Abdullayev',
    employee_id_number: 'DA-003',
    position: 'Dasturiy ta’minot muhandisi',
    department: 'Raqamli rivojlanish',
    phone: '+998 93 778 21 09',
    expected_arrival_time: '09:00',
    expected_departure_time: '18:00',
    photo_path: ASSET_AVATAR_3,
    face_updated_at: '2026-01-14T11:00:00Z',
    face_update_required: false,
    is_active: true,
    created_at: '2025-04-18T08:00:00Z',
    embeddings_count: 4,
    quality_score: 0.95,
    avatar_seed: 3,
  },
  {
    id: 4,
    full_name: 'Dilnoza Saidova',
    employee_id_number: 'DA-004',
    position: 'Kadrlar bo‘limi mutaxassisi',
    department: 'Kadrlar boshqaruvi',
    phone: '+998 97 220 90 34',
    expected_arrival_time: '09:00',
    expected_departure_time: '18:00',
    photo_path: ASSET_AVATAR_4,
    face_updated_at: '2026-02-05T14:20:00Z',
    face_update_required: false,
    is_active: true,
    created_at: '2025-01-15T08:00:00Z',
    embeddings_count: 5,
    quality_score: 0.98,
    avatar_seed: 4,
  },
  {
    id: 5,
    full_name: 'Boburmirzo Qodirov',
    employee_id_number: 'DA-005',
    position: 'Yuridik maslahatchi',
    department: 'Huquqiy ekspertiza',
    phone: '+998 90 884 12 77',
    expected_arrival_time: '09:00',
    expected_departure_time: '18:00',
    photo_path: null,
    face_updated_at: '2025-11-21T09:00:00Z',
    face_update_required: false,
    is_active: true,
    created_at: '2025-05-03T08:00:00Z',
    embeddings_count: 3,
    quality_score: 0.91,
    avatar_seed: 5,
  },
  {
    id: 6,
    full_name: 'Shahnoza Ismoilova',
    employee_id_number: 'DA-006',
    position: 'Aktivlarni baholash mutaxassisi',
    department: 'Davlat aktivlari',
    phone: '+998 99 305 61 48',
    expected_arrival_time: '09:00',
    expected_departure_time: '18:00',
    photo_path: null,
    face_updated_at: '2026-03-01T10:12:00Z',
    face_update_required: false,
    is_active: true,
    created_at: '2025-06-12T08:00:00Z',
    embeddings_count: 4,
    quality_score: 0.93,
    avatar_seed: 6,
  },
  {
    id: 7,
    full_name: 'Umidjon Mirzayev',
    employee_id_number: 'DA-007',
    position: 'Tizim administratori',
    department: 'Raqamli rivojlanish',
    phone: '+998 94 119 33 55',
    expected_arrival_time: '09:00',
    expected_departure_time: '18:00',
    photo_path: null,
    face_updated_at: '2026-04-02T09:40:00Z',
    face_update_required: false,
    is_active: true,
    created_at: '2025-07-07T08:00:00Z',
    embeddings_count: 3,
    quality_score: 0.89,
    avatar_seed: 7,
  },
  {
    id: 8,
    full_name: 'Kamola Nazarova',
    employee_id_number: 'DA-008',
    position: 'Matbuot xizmati vakili',
    department: 'Jamoatchilik bilan aloqalar',
    phone: '+998 91 642 05 90',
    expected_arrival_time: '09:30',
    expected_departure_time: '18:30',
    photo_path: null,
    face_updated_at: null,
    face_update_required: true,
    is_active: true,
    created_at: '2025-08-22T08:00:00Z',
    embeddings_count: 0,
    quality_score: 0,
    avatar_seed: 8,
  },
  {
    id: 9,
    full_name: 'Farrux Toshmatov',
    employee_id_number: 'DA-009',
    position: 'Xavfsizlik bo‘yicha inspektor',
    department: 'Ma’muriy-xo‘jalik',
    phone: '+998 90 990 71 23',
    expected_arrival_time: '08:30',
    expected_departure_time: '17:30',
    photo_path: null,
    face_updated_at: '2026-01-29T08:15:00Z',
    face_update_required: false,
    is_active: true,
    created_at: '2024-11-11T08:00:00Z',
    embeddings_count: 4,
    quality_score: 0.94,
    avatar_seed: 9,
  },
  {
    id: 10,
    full_name: 'Nodira Yusupova',
    employee_id_number: 'DA-010',
    position: 'Davlat mulki reestri eksperti',
    department: 'Davlat aktivlari',
    phone: '+998 95 401 88 16',
    expected_arrival_time: '09:00',
    expected_departure_time: '18:00',
    photo_path: null,
    face_updated_at: '2026-02-19T12:00:00Z',
    face_update_required: false,
    is_active: true,
    created_at: '2025-09-01T08:00:00Z',
    embeddings_count: 3,
    quality_score: 0.92,
    avatar_seed: 10,
  },
];

function makeDateAt(daysAgo: number, hour: number, minute: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, Math.floor((daysAgo * 13 + minute) % 50), 0);
  return d.toISOString();
}

export function buildInitialLogs(): AttendanceLog[] {
  const logs: AttendanceLog[] = [];
  let nextId = 1001;

  // Deterministic 14-day historical records for rich trend charts
  const dailyPatterns: { empIdx: number; inH: number; inM: number; outH?: number; outM?: number; status: 'on_time' | 'late' }[] = [
    { empIdx: 0, inH: 8, inM: 42, outH: 18, outM: 12, status: 'on_time' },
    { empIdx: 1, inH: 8, inM: 51, outH: 18, outM: 4, status: 'on_time' },
    { empIdx: 2, inH: 9, inM: 18, outH: 18, outM: 32, status: 'late' },
    { empIdx: 3, inH: 8, inM: 47, outH: 18, outM: 5, status: 'on_time' },
    { empIdx: 4, inH: 8, inM: 55, outH: 17, outM: 58, status: 'on_time' },
    { empIdx: 5, inH: 9, inM: 11, outH: 18, outM: 20, status: 'late' },
    { empIdx: 6, inH: 8, inM: 39, outH: 18, outM: 15, status: 'on_time' },
    { empIdx: 8, inH: 8, inM: 19, outH: 17, outM: 34, status: 'on_time' },
    { empIdx: 9, inH: 8, inM: 58, outH: 18, outM: 2, status: 'on_time' },
  ];

  // Historical days (13 days ago down to 1 day ago)
  for (let d = 13; d >= 1; d--) {
    dailyPatterns.forEach((p, i) => {
      // Skip 1-2 employees deterministically on some days for realistic variation
      if ((d + i) % 9 === 0) return;
      const emp = INITIAL_EMPLOYEES[p.empIdx];
      const jitter = (d * 7 + i * 5) % 14 - 5;
      const inMin = Math.max(5, Math.min(58, p.inM + jitter));
      const status: 'on_time' | 'late' =
        p.inH > 9 || (p.inH === 9 && inMin > 0) || (emp.expected_arrival_time === '08:30' && p.inH === 8 && inMin > 30)
          ? 'late'
          : 'on_time';
      logs.push({
        id: nextId++,
        employee_id: emp.id,
        employee_name: emp.full_name,
        employee_position: emp.position,
        employee_id_number: emp.employee_id_number,
        is_known: true,
        camera_id: 'cam_in',
        direction: 'IN',
        status,
        confidence: 0.84 + ((d + i) % 13) * 0.01,
        snapshot_path: emp.photo_path,
        frame_path: ASSET_CAM_IN,
        bbox: [410, 180, 560, 380],
        timestamp: makeDateAt(d, p.inH, inMin),
        avatar_seed: emp.avatar_seed,
      });
      if (p.outH != null && p.outM != null && (d + i) % 5 !== 0) {
        logs.push({
          id: nextId++,
          employee_id: emp.id,
          employee_name: emp.full_name,
          employee_position: emp.position,
          employee_id_number: emp.employee_id_number,
          is_known: true,
          camera_id: 'cam_out',
          direction: 'OUT',
          status: 'on_time',
          confidence: 0.86 + ((d + i) % 11) * 0.01,
          snapshot_path: emp.photo_path,
          frame_path: ASSET_CAM_OUT,
          bbox: [520, 200, 670, 410],
          timestamp: makeDateAt(d, p.outH, p.outM),
          avatar_seed: emp.avatar_seed,
        });
      }
    });

    if (d % 4 === 0) {
      logs.push({
        id: nextId++,
        employee_id: null,
        employee_name: null,
        employee_position: null,
        employee_id_number: null,
        is_known: false,
        camera_id: 'cam_in',
        direction: 'IN',
        status: 'on_time',
        confidence: 0.28,
        snapshot_path: null,
        frame_path: ASSET_CAM_IN,
        bbox: [360, 195, 495, 365],
        timestamp: makeDateAt(d, 11, 14),
        avatar_seed: 90 + d,
      });
    }
  }

  // Today's crisp events
  const todayEntries: { empIdx: number; h: number; m: number; status: 'on_time' | 'late'; conf: number }[] = [
    { empIdx: 8, h: 8, m: 18, status: 'on_time', conf: 0.94 },
    { empIdx: 0, h: 8, m: 41, status: 'on_time', conf: 0.96 },
    { empIdx: 3, h: 8, m: 46, status: 'on_time', conf: 0.95 },
    { empIdx: 1, h: 8, m: 53, status: 'on_time', conf: 0.93 },
    { empIdx: 6, h: 8, m: 57, status: 'on_time', conf: 0.91 },
    { empIdx: 4, h: 9, m: 14, status: 'late', conf: 0.89 },
    { empIdx: 2, h: 9, m: 22, status: 'late', conf: 0.94 },
  ];

  for (const e of todayEntries) {
    const emp = INITIAL_EMPLOYEES[e.empIdx];
    logs.push({
      id: nextId++,
      employee_id: emp.id,
      employee_name: emp.full_name,
      employee_position: emp.position,
      employee_id_number: emp.employee_id_number,
      is_known: true,
      camera_id: 'cam_in',
      direction: 'IN',
      status: e.status,
      confidence: e.conf,
      snapshot_path: emp.photo_path,
      frame_path: ASSET_CAM_IN,
      bbox: [430, 175, 585, 390],
      timestamp: makeDateAt(0, e.h, e.m),
      avatar_seed: emp.avatar_seed,
    });
  }

  // One unknown visitor today
  logs.push({
    id: nextId++,
    employee_id: null,
    employee_name: null,
    employee_position: null,
    employee_id_number: null,
    is_known: false,
    camera_id: 'cam_in',
    direction: 'IN',
    status: 'on_time',
    confidence: 0.24,
    snapshot_path: null,
    frame_path: ASSET_CAM_IN,
    bbox: [320, 210, 460, 395],
    timestamp: makeDateAt(0, 10, 12),
    avatar_seed: 99,
  });

  // One mid-day exit for Sardorbek
  logs.push({
    id: nextId++,
    employee_id: INITIAL_EMPLOYEES[0].id,
    employee_name: INITIAL_EMPLOYEES[0].full_name,
    employee_position: INITIAL_EMPLOYEES[0].position,
    employee_id_number: INITIAL_EMPLOYEES[0].employee_id_number,
    is_known: true,
    camera_id: 'cam_out',
    direction: 'OUT',
    status: 'on_time',
    confidence: 0.95,
    snapshot_path: INITIAL_EMPLOYEES[0].photo_path,
    frame_path: ASSET_CAM_OUT,
    bbox: [505, 190, 650, 390],
    timestamp: makeDateAt(0, 12, 34),
    avatar_seed: INITIAL_EMPLOYEES[0].avatar_seed,
  });

  return logs.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}
