// Backend manzili avtomatik aniqlanadi:
//  - localhost yoki IP orqali ochilsa (LAN, Tailscale): http://<host>:8000
//  - domen/tunnel orqali ochilsa: o'sha manzilning o'zi (proxy /api va /ws ni backendga yo'naltiradi)
// VITE_API_URL berilsa, u ustun turadi.
const envUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
const host = window.location.hostname;
const isLocalHost = host === 'localhost' || /^\d{1,3}(\.\d{1,3}){3}$/.test(host);

export const API_URL: string = (
  envUrl || (isLocalHost ? `http://${host}:8000` : window.location.origin)
).replace(/\/$/, '');

export const WS_URL: string = API_URL.replace(/^http/, 'ws') + '/ws/notifications';
