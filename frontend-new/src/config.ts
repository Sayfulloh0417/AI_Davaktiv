// Backend URL auto-detection matching AI_Davaktiv FastAPI deployment:
// - If VITE_API_URL is set, it always takes priority.
// - On localhost or LAN/Tailscale IP: http://<host>:8000
// - On production domain/tunnel: same origin (reverse proxy forwards /api and /ws)
const envUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
const envMode = (import.meta.env.VITE_APP_MODE as string | undefined)?.trim().toLowerCase();

const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:8000';
const isLocalHost =
  host === 'localhost' || host === '127.0.0.1' || /^\d{1,3}(\.\d{1,3}){3}$/.test(host);

export const API_URL: string = (
  envUrl || (isLocalHost ? `http://${host}:8000` : origin)
).replace(/\/$/, '');

export const WS_URL: string = API_URL.replace(/^http/, 'ws') + '/ws/notifications';

// AI_Davaktiv serverida doim jonli (live) rejim. Namuna (demo) rejimi faqat
// VITE_APP_MODE=demo berilganda yoqiladi (masalan, backendsiz ko'rib chiqish uchun).
export const DEFAULT_MODE: 'demo' | 'live' = envMode === 'demo' ? 'demo' : 'live';
