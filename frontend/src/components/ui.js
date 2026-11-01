import { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { useT } from "../i18n";

const P = {
  dashboard: "M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z",
  users: "M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z",
  log: "M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z",
  chart: "M5 9.2h3V19H5zM10.6 5h2.8v14h-2.8zm5.6 8H19v6h-2.8z",
  logout: "M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z",
  plus: "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z",
  edit: "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z",
  trash: "M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z",
  camera: "M9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z",
  search: "M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z",
  close: "M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z",
  download: "M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z",
  sun: "M6.76 4.84l-1.8-1.79-1.41 1.41 1.79 1.79 1.42-1.41zM4 10.5H1v2h3v-2zm9-9.95h-2V3.5h2V.55zm7.45 3.91l-1.41-1.41-1.79 1.79 1.41 1.41 1.79-1.79zm-3.21 13.7l1.79 1.8 1.41-1.41-1.8-1.79-1.4 1.4zM20 10.5v2h3v-2h-3zm-8-5c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6zm-1 16.95h2V19.5h-2v2.95zm-7.45-3.91l1.41 1.41 1.79-1.8-1.41-1.41-1.79 1.8z",
  moon: "M10 2c-1.82 0-3.53.5-5 1.35C7.99 5.08 10 8.3 10 12s-2.01 6.92-5 8.65C6.47 21.5 8.18 22 10 22c5.52 0 10-4.48 10-10S15.52 2 10 2z",
  check: "M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z",
  shield: "M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z",
  clock: "M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z",
  x: "M12 2C6.47 2 2 6.47 2 12s4.47 10 10 10 10-4.47 10-10S17.53 2 12 2zm5 13.59L15.59 17 12 13.41 8.41 17 7 15.59 10.59 12 7 8.41 8.41 7 12 10.59 15.59 7 17 8.41 13.41 12 17 15.59z",
};

export const Icon = ({ n, size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><path d={P[n]} /></svg>
);

const initials = (s = "") => s.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

export const Avatar = ({ name = "?", src, size = 40 }) =>
  src ? (
    <img className="avatar" style={{ width: size, height: size }} src={src} alt="" />
  ) : (
    <div className="avatar" style={{ width: size, height: size, fontSize: size * 0.38,
      background: "var(--primary-soft)", color: "var(--primary-soft-text)", border: "1px solid var(--border)" }}>
      {initials(name)}
    </div>
  );

export const STATE = {
  present: { label: "Vaqtida", cls: "ok" },
  late: { label: "Kechikdi", cls: "warn" },
  absent: { label: "Kelmadi", cls: "bad" },
  unknown: { label: "Noma'lum", cls: "bad" },
  on_time: { label: "Vaqtida", cls: "ok" },
  early_leave: { label: "Erta ketdi", cls: "bad" },
  in: { label: "Kirish", cls: "info" },
  out: { label: "Chiqish", cls: "gray" },
};
export const Badge = ({ k, children }) => {
  const { t } = useT();
  const s = STATE[k] || { label: k, cls: "gray" };
  return <span className={"badge " + s.cls}>{children || (STATE[k] ? t("st." + k) : s.label)}</span>;
};

export const fmtTime = (iso) => (iso ? new Date(iso).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" }) : "—");
export const fmtDT = (iso) => (iso ? new Date(iso).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—");
export const today = () => new Date().toISOString().slice(0, 10);

const modalStack = [];
function useModalEsc(onClose) {
  const ref = useRef(onClose);
  ref.current = onClose;
  useEffect(() => {
    const id = {};
    modalStack.push(id);
    const h = (e) => { if (e.key === "Escape" && modalStack[modalStack.length - 1] === id) ref.current(); };
    window.addEventListener("keydown", h);
    return () => { modalStack.splice(modalStack.indexOf(id), 1); window.removeEventListener("keydown", h); };
  }, []);
}

export function Modal({ title, onClose, children, wide }) {
  useModalEsc(onClose);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={"modal" + (wide ? " wide" : "")}>
        <div className="modal-h"><h3>{title}</h3><button className="icon-btn" onClick={onClose}><Icon n="close" /></button></div>
        {children}
      </div>
    </div>
  );
}

export const Empty = ({ text }) => { const { t } = useT(); return <div className="empty">{text || t("common.empty")}</div>; };

const TC = createContext(() => {});
export const useToast = () => useContext(TC);
export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const push = useCallback((msg, type = "ok") => {
    const id = Math.random();
    setList((l) => [...l, { id, msg, type }]);
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), 4500);
  }, []);
  return (
    <TC.Provider value={push}>
      {children}
      <div className="toasts">{list.map((t) => <div key={t.id} className={"toast " + t.type}>{t.msg}</div>)}</div>
    </TC.Provider>
  );
}

export const isUnknownName = (n) => !n || /^Noma'lum/i.test(n) || /^Неизвестн/i.test(n) || n === "Unknown";
export const personName = (t, n, known) => (known === false || isUnknownName(n) ? t("common.unknown") : n);
