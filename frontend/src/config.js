const _h = window.location.hostname;
const _isLocal = _h === "localhost" || /^\d{1,3}(\.\d{1,3}){3}$/.test(_h);
export const API_URL =
  process.env.REACT_APP_API_URL || (_isLocal ? `http://${_h}:8000` : window.location.origin);
export const WS_URL = API_URL.replace(/^http/, "ws") + "/ws/notifications";
