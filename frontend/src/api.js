import axios from "axios";
import { API_URL } from "./config";

const api = axios.create({ baseURL: API_URL });


api.interceptors.request.use((c) => {
  c.headers["Accept-Language"] = localStorage.getItem("lang") || "uz";
  return c;
});
api.interceptors.request.use((c) => {
  const t = localStorage.getItem("token");
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});

api.interceptors.response.use(
  (r) => r,
  (e) => {
    if (e.response?.status === 401 && !window.location.pathname.startsWith("/login")) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(e);
  }
);

export const errMsg = (e) => {
  const d = e.response?.data?.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((x) => x.msg).join(", ");
  return e.message || "Xatolik yuz berdi";
};

export const fileUrl = (p) => (p ? (p.startsWith("http") ? p : API_URL + p) : null);
export default api;
