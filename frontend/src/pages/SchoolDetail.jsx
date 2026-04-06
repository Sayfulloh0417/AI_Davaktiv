// SchoolDetail.jsx
// Joyi: frontend/src/pages/SchoolDetail.jsx

import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

// ── Ikonkalar ─────────────────────────────────────────────────────────────────
const Icons = {
  back: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>,
  students: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>,
  logs: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg>,
  unknown: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><circle cx="12" cy="8" r="5"/><path d="M12 13v3M12 19h.01"/><path d="M3 21h18"/></svg>,
  camera: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>,
  search: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>,
  entry: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3"/></svg>,
  exit: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg>,
  refresh: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>,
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
    <div className={`${sz} rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold`}>
      {name ? name[0].toUpperCase() : "?"}
    </div>
  );
};

// ── Stat karta ────────────────────────────────────────────────────────────────
const StatCard = ({ label, value, color }) => (
  <div className={`bg-slate-800 border border-slate-700 rounded-xl p-4 flex flex-col gap-1`}>
    <span className="text-slate-400 text-xs">{label}</span>
    <span className={`text-2xl font-bold ${color}`}>{value ?? "—"}</span>
  </div>
);

// ── Tab button ────────────────────────────────────────────────────────────────
const TabBtn = ({ icon, label, active, badge, onClick }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
      active ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white hover:bg-slate-700"
    }`}
  >
    {icon} {label}
    {badge > 0 && (
      <span className={`ml-1 text-xs px-1.5 py-0.5 rounded-full ${active ? "bg-blue-400 text-white" : "bg-slate-600 text-slate-300"}`}>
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
    <div className="flex items-center justify-between mt-4">
      <span className="text-slate-400 text-sm">Jami {total} ta</span>
      <div className="flex gap-2">
        <button onClick={() => onChange(page - 1)} disabled={page === 1} className="px-3 py-1 rounded bg-slate-700 text-sm disabled:opacity-40 hover:bg-slate-700">‹</button>
        <span className="px-3 py-1 text-sm text-slate-300">{page} / {pages}</span>
        <button onClick={() => onChange(page + 1)} disabled={page === pages} className="px-3 py-1 rounded bg-slate-700 text-sm disabled:opacity-40 hover:bg-slate-700">›</button>
      </div>
    </div>
  );
};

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
            className="bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 w-64"
          />
        </div>
        <input
          value={cls}
          onChange={e => setCls(e.target.value)}
          placeholder="Sinf (masalan: 9A)"
          className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 w-40"
        />
      </div>

      {/* Jadval */}
      {loading ? (
        <div className="text-center py-12 text-slate-400">Yuklanmoqda...</div>
      ) : data.students.length === 0 ? (
        <div className="text-center py-12 text-slate-400">O'quvchilar topilmadi</div>
      ) : (
        <div className="space-y-2">
          {data.students.map(s => (
            <div key={s.id} onClick={() => navigate(`/students/${s.id}`)} className="bg-slate-800 border border-slate-700 rounded-xl p-3 flex items-center gap-4 hover:border-blue-500 transition-colors cursor-pointer">
              <Avatar src={s.face_image} name={s.full_name} />
              <div className="flex-1 min-w-0">
                <div className="text-white font-medium truncate">{s.full_name}</div>
                <div className="text-slate-400 text-xs">{s.cls} sinf</div>
              </div>
              <div className="text-right">
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${s.came_today ? "bg-green-900 text-green-300" : "bg-slate-700 text-slate-400"}`}>
                  {s.came_today ? "✅ Keldi" : "Kelmadi"}
                </span>
                {s.last_seen && (
                  <div className="text-slate-400 text-xs mt-1">{formatTime(s.last_seen)}</div>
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
      const dateToFixed = dateTo ? new Date(new Date(dateTo).getTime() + 86400000).toISOString().split('T')[0] : undefined;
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
      <div className="flex gap-3 flex-wrap items-center">
        <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500" />
        <span className="text-slate-400">—</span>
        <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500" />
        <select value={direction} onChange={e => setDirection(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
          <option value="">Barchasi</option>
          <option value="entry">✅ Keldi</option>
          <option value="exit">🏠 Ketdi</option>
        </select>
        <button onClick={load} className="flex items-center gap-2 px-3 py-2 bg-slate-700 hover:bg-slate-700 rounded-lg text-sm text-white transition-colors">
          {Icons.refresh} Yangilash
        </button>
        <button onClick={() => setShowClearConfirm(true)} className="flex items-center gap-2 px-3 py-2 bg-red-700 hover:bg-red-600 rounded-lg text-sm text-white transition-colors">
          🗑️ Tozalash
        </button>
      </div>

      {showClearConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-slate-800 rounded-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold mb-4 text-red-400">Jurnalni tozalash</h3>
            <p className="text-slate-300 mb-6">Bu amal <strong>barcha davomat jurnallarini butunlay o'chiradi</strong>. Bu amalni qaytarib bo'lmaydi!</p>
            <p className="text-slate-400 text-sm mb-6">Jami: <strong>{data.total}</strong> ta yozuv o'chiriladi.</p>
            <div className="flex gap-3">
              <button onClick={async () => { await axios.delete(`${API}/schools/${schoolId}/attendance-logs/clear`); setShowClearConfirm(false); load(); }} className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2 rounded-lg font-semibold">Ha, tozalash</button>
              <button onClick={() => setShowClearConfirm(false)} className="flex-1 bg-slate-600 hover:bg-slate-500 text-slate-200 py-2 rounded-lg">Bekor qilish</button>
            </div>
          </div>
        </div>
      )}

      {/* Jadval */}
      {loading ? (
        <div className="text-center py-12 text-slate-400">Yuklanmoqda...</div>
      ) : data.logs.length === 0 ? (
        <div className="text-center py-12 text-slate-400">Loglar topilmadi</div>
      ) : (
        <div className="space-y-2">
          {data.logs.map(log => (
            <div
              key={log.id}
              onClick={() => setSelectedLog(log)}
              className="bg-slate-800 border border-slate-700 hover:border-blue-500 rounded-xl p-3 flex items-center gap-4 cursor-pointer transition-all"
            >
              {log.face_img
                ? <img src={`data:image/jpeg;base64,${log.face_img}`} className="w-10 h-10 rounded-full object-cover border-2 border-slate-700 flex-shrink-0" alt="" />
                : <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold flex-shrink-0">
                    {log.student_name ? log.student_name[0] : "?"}
                  </div>
              }
              <div className="flex-1 min-w-0">
                <div className="text-white font-medium truncate">{log.student_name}</div>
                <div className="text-slate-400 text-xs">{log.cls} sinf</div>
              </div>
              <div className="text-right flex-shrink-0">
                <span className={`text-xs font-medium flex items-center gap-1 justify-end ${log.direction === "entry" ? "text-green-300" : "text-orange-300"}`}>
                  {log.direction === "entry" ? Icons.entry : Icons.exit}
                  {log.direction === "entry" ? "Keldi" : "Ketdi"}
                </span>
                <div className="text-slate-400 text-xs mt-0.5">{formatTime(log.timestamp)}</div>
                {log.confidence && <div className="text-slate-400 text-xs">{log.confidence}%</div>}
              </div>
            </div>
          ))}
        </div>
      )}
      <Pagination page={page} total={data.total} limit={30} onChange={setPage} />

      {selectedLog && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setSelectedLog(null)}>
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 max-w-sm w-full" onClick={e => e.stopPropagation()}>
            <h3 className="text-white font-semibold mb-3">📋 Log ma'lumoti</h3>
            {selectedLog.face_img && (
              <img src={`data:image/jpeg;base64,${selectedLog.face_img}`} className="w-full rounded-xl mb-3 object-cover max-h-48" alt="" />
            )}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-400">O'quvchi</span><span className="text-white font-medium">{selectedLog.student_name}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Sinf</span><span className="text-white">{selectedLog.cls}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Holat</span><span className={selectedLog.direction === "entry" ? "text-green-300" : "text-orange-300"}>{selectedLog.direction === "entry" ? "→] Keldi" : "[→ Ketdi"}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Ishonch</span><span className="text-white">{selectedLog.confidence ? `${selectedLog.confidence}%` : "—"}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Vaqt</span><span className="text-white">{formatTime(selectedLog.timestamp)}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Kamera</span><span className="text-white">{selectedLog.camera_id || "—"}</span></div>
            </div>
            <button onClick={() => setSelectedLog(null)} className="mt-4 w-full bg-slate-700 hover:bg-slate-700 text-white rounded-lg py-2 text-sm transition-colors">Yopish</button>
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
      const dateToFixed = dateTo ? new Date(new Date(dateTo).getTime() + 86400000).toISOString().split('T')[0] : undefined;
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
      <div className="flex gap-3 flex-wrap items-center">
        <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500" />
        <span className="text-slate-400">—</span>
        <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500" />
        <button onClick={load} className="flex items-center gap-2 px-3 py-2 bg-slate-700 hover:bg-slate-700 rounded-lg text-sm text-white transition-colors">
          {Icons.refresh} Yangilash
        </button>
        <button onClick={() => setShowClearConfirm(true)} className="flex items-center gap-2 px-3 py-2 bg-red-700 hover:bg-red-600 rounded-lg text-sm text-white transition-colors">
          🗑️ Tozalash
        </button>

        {showClearConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-slate-800 rounded-xl p-6 max-w-md w-full mx-4">
              <h3 className="text-xl font-bold mb-4 text-red-400">Noma'lumlarni tozalash</h3>
              <p className="text-slate-300 mb-6">Bu amal <strong>barcha noma'lum loglarini butunlay o'chiradi</strong>. Bu amalni qaytarib bo'lmaydi!</p>
              <p className="text-slate-400 text-sm mb-6">Jami: <strong>{data.total}</strong> ta yozuv o'chiriladi.</p>
              <div className="flex gap-3">
                <button onClick={async () => { await axios.delete(`${API}/schools/${schoolId}/unknown-logs/clear`); setShowClearConfirm(false); load(); }} className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2 rounded-lg font-semibold">Ha, tozalash</button>
                <button onClick={() => setShowClearConfirm(false)} className="flex-1 bg-slate-600 hover:bg-slate-500 text-slate-200 py-2 rounded-lg">Bekor qilish</button>
              </div>
            </div>
          </div>
        )}

        {data.total > 0 && (
          <span className="text-xs bg-red-900 text-red-300 px-2 py-1 rounded-full">{data.total} ta noma'lum</span>
        )}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="text-center py-12 text-slate-400">Yuklanmoqda...</div>
      ) : data.logs.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <div className="text-5xl mb-3">👤</div>
          <div>Bu davrda noma'lum shaxs aniqlanmagan</div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {data.logs.map(log => (
            <div
              key={log.id}
              onClick={() => setSelected(log)}
              className="bg-slate-800 border border-slate-700 hover:border-red-500 rounded-xl overflow-hidden cursor-pointer transition-all hover:scale-105"
            >
              {log.face_img ? (
                <img src={`data:image/jpeg;base64,${log.face_img}`} className="w-full aspect-square object-cover" alt="" />
              ) : (
                <div className="w-full aspect-square bg-slate-700 flex items-center justify-center text-3xl">👤</div>
              )}
              <div className="p-2">
                <div className="text-xs text-slate-400 truncate">{log.camera_name}</div>
                <div className="text-xs text-slate-400">{formatTime(log.timestamp)}</div>
                <span className={`text-xs ${log.direction === "entry" ? "text-green-300" : "text-orange-300"}`}>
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
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setSelected(null)}>
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 max-w-sm w-full" onClick={e => e.stopPropagation()}>
            <h3 className="text-white font-semibold mb-3">Noma'lum shaxs</h3>
            {selected.face_img && (
              <img src={`data:image/jpeg;base64,${selected.face_img}`} className="w-full rounded-xl mb-3 object-cover max-h-64" alt="" />
            )}
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-400">Kamera</span><span className="text-white">{selected.camera_name}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Vaqt</span><span className="text-white">{formatTime(selected.timestamp)}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Holat</span><span className={selected.direction === "entry" ? "text-green-300" : "text-orange-300"}>{selected.direction === "entry" ? "Kirdi" : "Chiqdi"}</span></div>
            </div>
            <button onClick={() => setSelected(null)} className="mt-4 w-full bg-slate-700 hover:bg-slate-700 text-white rounded-lg py-2 text-sm transition-colors">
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

  if (loading) return <div className="text-center py-12 text-slate-400">Yuklanmoqda...</div>;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {cameras.map(c => (
        <div key={c.id} className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <div className="flex items-start justify-between mb-3">
            <div>
              <div className="text-white font-medium">{c.name}</div>
              {c.location && <div className="text-slate-400 text-xs mt-0.5">{c.location}</div>}
            </div>
            <span className={`text-xs px-2 py-1 rounded-full ${c.is_active ? "bg-green-900 text-green-300" : "bg-slate-700 text-slate-400"}`}>
              {c.is_active ? "● Faol" : "● Nofaol"}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-slate-700/50 rounded-lg p-2 text-center">
              <div className="text-lg font-bold text-blue-400">{c.today_logs}</div>
              <div className="text-xs text-slate-400">Bugun jami</div>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-2 text-center">
              <div className="text-lg font-bold text-red-400">{c.today_unknown}</div>
              <div className="text-xs text-slate-400">Noma'lum</div>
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
    // Maktab ma'lumotlari
    axios.get(`${API}/schools/${id}`).then(r => setSchool(r.data)).catch(() => {});
    // Summary
    axios.get(`${API}/schools/${id}/summary`).then(r => {
      setSummary(r.data);
      setUnknownCount(r.data.unknown_today || 0);
    }).catch(() => {});
  }, [id]);

  const tabs = [
    { key: "students", label: "O'quvchilar", icon: Icons.students },
    { key: "attendance", label: "Davomat loglari", icon: Icons.logs },
    { key: "unknown", label: "Noma'lumlar", icon: Icons.unknown, badge: unknownCount },
    { key: "cameras", label: "Kameralar", icon: Icons.camera },
  ];

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      {/* Header */}
      <div className="bg-slate-800 border-b border-slate-700 px-6 py-4">
        <div className="flex items-center gap-4 max-w-7xl mx-auto">
          <button
            onClick={() => navigate("/schools")}
            className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors text-sm"
          >
            {Icons.back} Orqaga
          </button>
          <div className="h-5 w-px bg-slate-600" />
          <div>
            <h1 className="text-lg font-semibold text-white">{school?.name || "Maktab"}</h1>
            {school?.address && <p className="text-slate-400 text-xs">{school.address}</p>}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6 space-y-6">
        {/* Statistika */}
        {summary && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard label="Jami o'quvchilar" value={summary.total_students} color="text-white" />
            <StatCard label="Bugun keldi" value={summary.came_today} color="text-green-300" />
            <StatCard label="Kelmadi" value={summary.absent_today} color="text-red-400" />
            <StatCard label="Noma'lumlar (bugun)" value={summary.unknown_today} color="text-orange-300" />
          </div>
        )}

        {/* Tablar */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-2xl overflow-hidden">
          {/* Tab navigatsiya */}
          <div className="flex gap-1 p-3 border-b border-slate-700 flex-wrap">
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

          {/* Tab kontent */}
          <div className="p-4">
            {activeTab === "students" && <StudentsTab schoolId={id} />}
            {activeTab === "attendance" && <AttendanceTab schoolId={id} />}
            {activeTab === "unknown" && <UnknownTab schoolId={id} />}
            {activeTab === "cameras" && <CamerasTab schoolId={id} />}
          </div>
        </div>
      </div>
    </div>
  );
}
