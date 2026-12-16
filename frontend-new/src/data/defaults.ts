import { BackendConfig, CameraInfo } from '../types';
import { API_URL, WS_URL } from '../config';

export const DEFAULT_CONFIG: BackendConfig = {
  mode: 'live',
  apiUrl: API_URL,
  wsUrl: WS_URL,
  matchThreshold: 0.45,
  cooldownSec: 180,
  botLang: 'uz',
  telegramEnabled: true,
};

// Kameralarning statik ma'lumoti (parolsiz). Jonli holat backenddan olinadi.
export const INITIAL_CAMERAS: CameraInfo[] = [
  {
    id: 'cam_in',
    name_uz: 'Kirish kamerasi',
    name_ru: 'Камера входа',
    name_en: 'Entry Camera',
    direction: 'IN',
    rtsp_url: 'rtsp://192.168.30.83:554',
    connected: false,
    running: false,
    fps: 0,
    resolution: '',
    detections_today: 0,
    last_event_at: null,
  },
  {
    id: 'cam_out',
    name_uz: 'Chiqish kamerasi',
    name_ru: 'Камера выхода',
    name_en: 'Exit Camera',
    direction: 'OUT',
    rtsp_url: 'rtsp://192.168.30.81:554',
    connected: false,
    running: false,
    fps: 0,
    resolution: '',
    detections_today: 0,
    last_event_at: null,
  },
];
