// SchoolDetail.jsx
// Joyi: frontend/src/pages/SchoolDetail.jsx

import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

// ── Ikonkalar ─────────────────────────────────────────────────────────────────
const Icons = {
  back: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>,
  students: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>,
  logs: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg>,
  unknown: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><circle cx="12" cy="8" r="5"/><path d="M12 13v3M12 19h.01"/><path d="M3 21h18"/></svg>,
  camera: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>,
  search: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>,
  entry: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3"/></svg>,
  exit: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg>,
  refresh: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>,
  trash: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>,
};

// ── Yordamchi funksiyalar ─────────────────────────────────────────────────────
const formatTime = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("uz-UZ", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

const Avatar = ({ src, name, size = "md" }) => {
  const sz = size === "sm" ? "w-8 h-8 text-xs" : "w-10 h-10 text-sm";
  if (src) return <img src={src.startsWith("/") ? `http://localhost:8000${src}` : `data:image/jpeg;base64,${src}`} className={`${sz} rounded-full object-cover border-2 border-slate-700`} alt={name} />;
  return (
    <div className={`${sz} rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold flex-shrink-0`}>
      {name ? name[0].toUpperCase() : "?"}
    </div>
  );
};

// ── Stat karta ────────────────────────────────────────────────────────────────
const StatCard = ({ label, value, color, icon }) => (
  <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 flex flex-col gap-2 hover:border-slate-600 transition-colors">
    <span className="text-slate-400 text-xs font-medium uppercase tracking-wide">{label}</span>
    <span className={`text-3xl font-bold ${color}`}>{value ?? "—"}</span>
  </div>
);

// ── Tab button ────────────────────────────────────────────────────────────────
const TabBtn = ({ icon, label, active, badge, onClick }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
      active
        ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
        : "text-slate-400 hover:text-white hover:bg-slate-700/70"
    }`}
  >
    {icon}
    <span>{label}</span>
    {badge > 0 && (
      <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${
        active ? "bg-white/20 text-white" : "bg-red-500/20 text-red-400"
      }`}>
        {badge}
      </span>
    )}
  </button>
);

// ── Pagination ────────────────────────────────────────────────────────────────
const Pagination = ({ page, total, limit, onChange }) => {
  const pages = Math.ceil(total / limit);
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-700">
      <span className="text-slate-400 text-sm">Jami <span className="text-white font-medium">{total}</span> ta</span>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onChange(page - 1)}
          disabled={page === 1}
          className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >‹</button>
        <span className="px-3 py-1.5 text-sm text-slate-300 bg-slate-800 rounded-lg border border-slate-700">
          {page} / {pages}
        </span>
        <button
          onClick={() => onChange(page + 1)}
          disabled={page === pages}
          className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >›</button>
      </div>
    </div>
  );
};

// ── Confirm Modal ─────────────────────────────────────────────────────────────
const ConfirmModal = ({ title, description, count, onConfirm, onCancel }) => (
  <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
    <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-md w-full shadow-2xl">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center text-red-400 text-xl">🗑️</div>
        <h3 className="text-lg font-bold text-red-400">{title}</h3>
      </div>
      <p className="text-slate-300 mb-3">{description}</p>
      <p className="text-slate-400 text-sm mb-6 bg-slate-700/50 rounded-lg px-3 py-2">
        Jami: <strong className="text-white">{count}</strong> ta yozuv o'chiriladi
      </p>
      <div className="flex gap-3">
        <button onClick={onCancel} className="flex-1 bg-slate-700 hover:bg-slate-600 text-slate-200 py-2.5 rounded-xl text-sm font-medium transition-colors">
          Bekor qilish
        </button>
        <button onClick={onConfirm} className="flex-1 bg-red-600 hover:bg-red-500 text-white py-2.5 rounded-xl text-sm font-semibold transition-colors">
          Ha, o'chirish
        </button>
      </div>
    </div>
  </div>
);

// ════════════════════════════════════════════════════════════════════════════
// TAB 1 — O'quvchilar
// ════════════════════════════════════════════════════════════════════════════
const StudentsTab = ({ schoolId }) => {
  const navigate = useNavigate();
  const [data, setData] = useState({ students: [], total: 0 });
  const [search, setSearch] = useState("");
  const [cls, setCls] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/schools/${schoolId}/students`, {
        params: { search: search || undefined, cls: cls || undefined, page, limit: 20 },
      });
      setData(res.data);
    } finally {
      setLoading(false);
    }
  }, [schoolId, search, cls, page]);

  useEffect(() => { setPage(1); }, [search, cls]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-4">
      {/* Filter */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">{Icons.search}</span>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Ism bo'yicha qidirish..."
            className="bg-slate-700/50 border border-slate-600 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:bg-slate-700 transition-all w-64"
          />
        </div>
        <input
          value={cls}
          onChange={e => setCls(e.target.value)}
          placeholder="Sinf (masalan: 9A)"
          className="bg-slate-700/50 border border-slate-600 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:bg-slate-700 transition-all w-44"
        />
      </div>

      {/* Jadval */}
      {loading ? (
        <div className="text-center py-16 text-slate-400">
          <div className="animate-spin text-3xl mb-2">⏳</div>
          Yuklanmoqda...
        </div>
      ) : data.students.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <div className="text-4xl mb-3">👥</div>
          O'quvchilar topilmadi
        </div>
      ) : (
        <div className="space-y-2">
          {data.students.map(s => (
            <div
              key={s.id}
              onClick={() => navigate(`/students/${s.id}`)}
              className="bg-slate-700/30 border border-slate-700 rounded-xl p-3.5 flex items-center gap-4 hover:border-blue-500/60 hover:bg-slate-700/50 transition-all cursor-pointer group"
            >
              <Avatar src={s.face_image} name={s.full_name} />
              <div className="flex-1 min-w-0">
                <div className="text-white font-medium truncate group-hover:text-blue-300 transition-colors">{s.full_name}</div>
                <div className="text-slate-400 text-xs mt-0.5">{s.cls} sinf</div>
              </div>
              <div className="text-right flex-shrink-0">
                <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                  s.came_today
                    ? "bg-green-500/20 text-green-300 border border-green-500/30"
                    : "bg-slate-600/50 text-slate-400 border border-slate-600"
                }`}>
                  {s.came_today ? "✅ Keldi" : "Kelmadi"}
                </span>
                {s.last_seen && (
                  <div className="text-slate-500 text-xs mt-1">{formatTime(s.last_seen)}</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      <Pagination page={page} total={data.total} limit={20} onChange={setPage} />
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════
// TAB 2 — Davomat loglari
// ════════════════════════════════════════════════════════════════════════════
const AttendanceTab = ({ schoolId }) => {
  const [selectedLog, setSelectedLog] = useState(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const today = new Date().toISOString().split("T")[0];
  const [data, setData] = useState({ logs: [], total: 0 });
  const [dateFrom, setDateFrom] = useState(today);
  const [dateTo, setDateTo] = useState(today);
  const [direction, setDirection] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const dateToFixed = dateTo
        ? new Date(new Date(dateTo).getTime() + 86400000).toISOString().split("T")[0]
        : undefined;
      const res = await axios.get(`${API}/schools/${schoolId}/attendance-logs`, {
        params: { date_from: dateFrom || undefined, date_to: dateToFixed, direction: direction || undefined, page, limit: 30 },
      });
      setData(res.data);
    } finally {
      setLoading(false);
    }
  }, [schoolId, dateFrom, dateTo, direction, page]);

  useEffect(() => { setPage(1); }, [dateFrom, dateTo, direction]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-4">
      {/* Filter */}
      <div className="flex gap-2 flex-wrap items-center">
        <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
          className="bg-slate-700/50 border border-slate-600 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500 transition-all" />
        <span className="text-slate-500">—</span>
        <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
          className="bg-slate-700/50 border border-slate-600 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500 transition-all" />
        <select value={direction} onChange={e => setDirection(e.target.value)}
          className="bg-slate-700/50 border border-slate-600 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500 transition-all">
          <option value="">Barchasi</option>
          <option value="entry">✅ Keldi</option>
          <option value="exit">🏠 Ketdi</option>
        </select>
        <button onClick={load}
          className="flex items-center gap-2 px-4 py-2.5 bg-slate-700 hover:bg-slate-600 border border-slate-600 rounded-xl text-sm text-white transition-colors">
          {Icons.refresh} Yangilash
        </button>
        <button onClick={() => setShowClearConfirm(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 rounded-xl text-sm text-red-400 hover:text-red-300 transition-colors ml-auto">
          {Icons.trash} Tozalash
        </button>
      </div>

      {showClearConfirm && (
        <ConfirmModal
          title="Jurnalni tozalash"
          description="Bu amal barcha davomat jurnallarini butunlay o'chiradi. Bu amalni qaytarib bo'lmaydi!"
          count={data.total}
          onCancel={() => setShowClearConfirm(false)}
          onConfirm={async () => {
            await axios.delete(`${API}/schools/${schoolId}/attendance-logs/clear`);
            setShowClearConfirm(false);
            load();
          }}
        />
      )}

      {/* Jadval */}
      {loading ? (
        <div className="text-center py-16 text-slate-400">Yuklanmoqda...</div>
      ) : data.logs.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <div className="text-4xl mb-3">📋</div>
          Loglar topilmadi
        </div>
      ) : (
        <div className="space-y-2">
          {data.logs.map(log => (
            <div
              key={log.id}
              onClick={() => setSelectedLog(log)}
              className="bg-slate-700/30 border border-slate-700 hover:border-blue-500/60 hover:bg-slate-700/50 rounded-xl p-3.5 flex items-center gap-4 cursor-pointer transition-all"
            >
              {log.face_img
                ? <img src={`data:image/jpeg;base64,${log.face_img}`} className="w-10 h-10 rounded-full object-cover border-2 border-slate-600 flex-shrink-0" alt="" />
                : <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold flex-shrink-0">
                    {log.student_name ? log.student_name[0] : "?"}
                  </div>
              }
              <div className="flex-1 min-w-0">
                <div className="text-white font-medium truncate">{log.student_name}</div>
                <div className="text-slate-400 text-xs mt-0.5">{log.cls} sinf</div>
              </div>
              <div className="text-right flex-shrink-0 space-y-1">
                <div className={`text-xs font-medium flex items-center gap-1 justify-end ${
                  log.direction === "entry" ? "text-green-400" : "text-orange-400"
                }`}>
                  {log.direction === "entry" ? Icons.entry : Icons.exit}
                  {log.direction === "entry" ? "Keldi" : "Ketdi"}
                </div>
                <div className="text-slate-500 text-xs">{formatTime(log.timestamp)}</div>
                {log.confidence && <div className="text-slate-500 text-xs">{log.confidence}%</div>}
              </div>
            </div>
          ))}
        </div>
      )}
      <Pagination page={page} total={data.total} limit={30} onChange={setPage} />

      {/* Log detail modal */}
      {selectedLog && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setSelectedLog(null)}>
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 max-w-sm w-full shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-white font-semibold mb-4 flex items-center gap-2">📋 Log ma'lumoti</h3>
            {selectedLog.face_img && (
              <img src={`data:image/jpeg;base64,${selectedLog.face_img}`} className="w-full rounded-xl mb-4 object-cover max-h-48" alt="" />
            )}
            <div className="space-y-2.5 text-sm">
              {[
                { label: "O'quvchi", value: selectedLog.student_name, cls: "text-white font-medium" },
                { label: "Sinf", value: selectedLog.cls },
                { label: "Holat", value: selectedLog.direction === "entry" ? "→ Keldi" : "← Ketdi", cls: selectedLog.direction === "entry" ? "text-green-300" : "text-orange-300" },
                { label: "Ishonch", value: selectedLog.confidence ? `${selectedLog.confidence}%` : "—" },
                { label: "Vaqt", value: formatTime(selectedLog.timestamp) },
                { label: "Kamera", value: selectedLog.camera_id || "—" },
              ].map(({ label, value, cls }) => (
                <div key={label} className="flex justify-between items-center py-1 border-b border-slate-700/50 last:border-0">
                  <span className="text-slate-400">{label}</span>
                  <span className={cls || "text-white"}>{value}</span>
                </div>
              ))}
            </div>
            <button onClick={() => setSelectedLog(null)} className="mt-5 w-full bg-slate-700 hover:bg-slate-600 text-white rounded-xl py-2.5 text-sm font-medium transition-colors">
              Yopish
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════
// TAB 3 — Noma'lumlar (Unknown)
// ════════════════════════════════════════════════════════════════════════════
const UnknownTab = ({ schoolId }) => {
  const today = new Date().toISOString().split("T")[0];
  const [data, setData] = useState({ logs: [], total: 0 });
  const [dateFrom, setDateFrom] = useState(today);
  const [dateTo, setDateTo] = useState(today);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const dateToFixed = dateTo
        ? new Date(new Date(dateTo).getTime() + 86400000).toISOString().split("T")[0]
        : undefined;
      const res = await axios.get(`${API}/schools/${schoolId}/unknown-logs`, {
        params: { date_from: dateFrom || undefined, date_to: dateToFixed, page, limit: 30 },
      });
      setData(res.data);
    } finally {
      setLoading(false);
    }
  }, [schoolId, dateFrom, dateTo, page]);

  useEffect(() => { setPage(1); }, [dateFrom, dateTo]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-4">
      {/* Filter */}
      <div className="flex gap-2 flex-wrap items-center">
        <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
          className="bg-slate-700/50 border border-slate-600 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500 transition-all" />
        <span className="text-slate-500">—</span>
        <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
          className="bg-slate-700/50 border border-slate-600 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500 transition-all" />
        <button onClick={load}
          className="flex items-center gap-2 px-4 py-2.5 bg-slate-700 hover:bg-slate-600 border border-slate-600 rounded-xl text-sm text-white transition-colors">
          {Icons.refresh} Yangilash
        </button>
        {data.total > 0 && (
          <span className="text-xs bg-red-500/20 border border-red-500/30 text-red-400 px-2.5 py-1 rounded-full font-medium">
            {data.total} ta noma'lum
          </span>
        )}
        <button onClick={() => setShowClearConfirm(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 rounded-xl text-sm text-red-400 hover:text-red-300 transition-colors ml-auto">
          {Icons.trash} Tozalash
        </button>
      </div>

      {showClearConfirm && (
        <ConfirmModal
          title="Noma'lumlarni tozalash"
          description="Bu amal barcha noma'lum loglarini butunlay o'chiradi. Bu amalni qaytarib bo'lmaydi!"
          count={data.total}
          onCancel={() => setShowClearConfirm(false)}
          onConfirm={async () => {
            await axios.delete(`${API}/schools/${schoolId}/unknown-logs/clear`);
            setShowClearConfirm(false);
            load();
          }}
        />
      )}

      {/* Grid */}
      {loading ? (
        <div className="text-center py-16 text-slate-400">Yuklanmoqda...</div>
      ) : data.logs.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <div className="text-5xl mb-3">👤</div>
          <div>Bu davrda noma'lum shaxs aniqlanmagan</div>
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
          {data.logs.map(log => (
            <div
              key={log.id}
              onClick={() => setSelected(log)}
              className="bg-slate-800 border border-slate-700 hover:border-red-500/60 rounded-xl overflow-hidden cursor-pointer transition-all hover:scale-[1.02] hover:shadow-lg"
            >
              {log.face_img ? (
                <img src={`data:image/jpeg;base64,${log.face_img}`} className="w-full aspect-square object-cover max-h-29" alt="" />
              ) : (
                <div className="w-full aspect-square bg-slate-700 flex items-center justify-center text-3xl">👤</div>
              )}
              <div className="p-2.5 space-y-0.5">
                <div className="text-xs text-slate-400 truncate">{log.camera_name}</div>
                <div className="text-xs text-slate-500">{formatTime(log.timestamp)}</div>
                <span className={`text-xs font-medium ${log.direction === "entry" ? "text-green-400" : "text-orange-400"}`}>
                  {log.direction === "entry" ? "↩ Kirdi" : "↪ Chiqdi"}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination page={page} total={data.total} limit={30} onChange={setPage} />

      {/* Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setSelected(null)}>
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 max-w-sm w-full shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-white font-semibold mb-4">👤 Noma'lum shaxs</h3>
            {selected.face_img && (
              <img src={`data:image/jpeg;base64,${selected.face_img}`} className="w-full rounded-xl mb-4 object-cover max-h-64" alt="" />
            )}
            <div className="space-y-2.5 text-sm">
              {[
                { label: "Kamera", value: selected.camera_name },
                { label: "Vaqt", value: formatTime(selected.timestamp) },
                { label: "Holat", value: selected.direction === "entry" ? "Kirdi" : "Chiqdi", cls: selected.direction === "entry" ? "text-green-300" : "text-orange-300" },
              ].map(({ label, value, cls }) => (
                <div key={label} className="flex justify-between items-center py-1 border-b border-slate-700/50 last:border-0">
                  <span className="text-slate-400">{label}</span>
                  <span className={cls || "text-white"}>{value}</span>
                </div>
              ))}
            </div>
            <button onClick={() => setSelected(null)} className="mt-5 w-full bg-slate-700 hover:bg-slate-600 text-white rounded-xl py-2.5 text-sm font-medium transition-colors">
              Yopish
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════
// TAB 4 — Kameralar
// ════════════════════════════════════════════════════════════════════════════
const CamerasTab = ({ schoolId }) => {
  const [cameras, setCameras] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    axios.get(`${API}/schools/${schoolId}/cameras`)
      .then(r => setCameras(r.data))
      .finally(() => setLoading(false));
  }, [schoolId]);

  if (loading) return <div className="text-center py-16 text-slate-400">Yuklanmoqda...</div>;

  if (cameras.length === 0) return (
    <div className="text-center py-16 text-slate-400">
      <div className="text-4xl mb-3">📹</div>
      Kameralar topilmadi
    </div>
  );

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {cameras.map(c => (
        <div key={c.id} className="bg-slate-700/30 border border-slate-700 hover:border-slate-600 rounded-xl p-4 transition-colors">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1 min-w-0 mr-3">
              <div className="text-white font-semibold truncate">{c.name}</div>
              {c.location && <div className="text-slate-400 text-xs mt-0.5">{c.location}</div>}
            </div>
            <span className={`text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0 ${
              c.is_active
                ? "bg-green-500/20 text-green-300 border border-green-500/30"
                : "bg-slate-600/50 text-slate-400 border border-slate-600"
            }`}>
              {c.is_active ? "● Faol" : "● Nofaol"}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-slate-700/50 rounded-xl p-3 text-center">
              <div className="text-2xl font-bold text-blue-400">{c.today_logs}</div>
              <div className="text-xs text-slate-400 mt-0.5">Bugun jami</div>
            </div>
            <div className="bg-slate-700/50 rounded-xl p-3 text-center">
              <div className="text-2xl font-bold text-red-400">{c.today_unknown}</div>
              <div className="text-xs text-slate-400 mt-0.5">Noma'lum</div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

// ════════════════════════════════════════════════════════════════════════════
// ASOSIY KOMPONENT — SchoolDetail
// ════════════════════════════════════════════════════════════════════════════
export default function SchoolDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [school, setSchool] = useState(null);
  const [summary, setSummary] = useState(null);
  const [activeTab, setActiveTab] = useState("students");
  const [unknownCount, setUnknownCount] = useState(0);

  useEffect(() => {
    axios.get(`${API}/schools/${id}`).then(r => setSchool(r.data)).catch(() => {});
    axios.get(`${API}/schools/${id}/summary`).then(r => {
      setSummary(r.data);
      setUnknownCount(r.data.unknown_today || 0);
    }).catch(() => {});
  }, [id]);

  const tabs = [
    { key: "students",   label: "O'quvchilar",    icon: Icons.students },
    { key: "attendance", label: "Davomat loglari", icon: Icons.logs },
    { key: "unknown",    label: "Noma'lumlar",     icon: Icons.unknown, badge: unknownCount },
    { key: "cameras",    label: "Kameralar",       icon: Icons.camera },
  ];

  return (
    <div className="text-white">

      {/* ── TOP BAR: Orqaga + Maktab nomi ── */}
      <div className="flex items-center gap-4 px-8 py-6 mt-4">
          <button
            onClick={() => navigate("/schools")}
            className="flex items-center gap-2 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 px-4 py-2 rounded-lg text-base font-medium transition-all"
          >
            {Icons.back}
            <span>Orqaga</span>
          </button>
          <div className="h-5 w-px bg-slate-700" />
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-white truncate">{school?.name || "Maktab"}</h1>
            {school?.address && <p className="text-slate-400 text-xs truncate">{school.address}</p>}
          </div>
      </div>

      {/* ── KONTENT ── */}
      <div className="px-6 py-6 space-y-6">

        {/* Statistika kartalar */}
        {summary && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard label="Jami o'quvchilar" value={summary.total_students}  color="text-white" />
            <StatCard label="Bugun keldi"       value={summary.came_today}     color="text-green-400" />
            <StatCard label="Kelmadi"           value={summary.absent_today}   color="text-red-400" />
            <StatCard label="Noma'lumlar"       value={summary.unknown_today}  color="text-orange-400" />
          </div>
        )}

        {/* Tab panel */}
        <div className="bg-slate-800/40 border border-slate-700 rounded-2xl overflow-hidden">

          {/* Tab navigation */}
          <div className="px-3 pt-3 pb-0 border-b border-slate-700">
            <div className="flex gap-1 overflow-x-auto pb-3 scrollbar-hide">
              {tabs.map(t => (
                <TabBtn
                  key={t.key}
                  icon={t.icon}
                  label={t.label}
                  active={activeTab === t.key}
                  badge={t.badge}
                  onClick={() => setActiveTab(t.key)}
                />
              ))}
            </div>
          </div>

          {/* Tab content */}
          <div className="p-4 sm:p-6">
            {activeTab === "students"   && <StudentsTab   schoolId={id} />}
            {activeTab === "attendance" && <AttendanceTab schoolId={id} />}
            {activeTab === "unknown"    && <UnknownTab    schoolId={id} />}
            {activeTab === "cameras"    && <CamerasTab    schoolId={id} />}
          </div>
        </div>
      </div>
    </div>
  );
}
