export const API_URL = process.env.REACT_APP_API_URL || `http://${window.location.hostname}:8000`;
export const WS_URL = API_URL.replace(/^http/, "ws") + "/ws/notifications";
