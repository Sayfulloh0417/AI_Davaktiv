import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n';
import Sidebar from '../components/Sidebar';
import { attendanceAPI } from '../services/api';
import axios from 'axios';

const API_URL = 'http://localhost:8000';

function StatCard({ icon, title, value, color, bg }) {
  const { t } = useTranslation();
  return (
    <div className={`${bg} rounded-xl p-4 shadow-sm`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xl">{icon}</span>
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${color}`}>{t('today_label')}</span>
      </div>
      <p className="text-2xl font-bold text-slate-100">{value ?? '—'}</p>
      <p className="text-xs text-slate-400 mt-1">{title}</p>
    </div>
  );
}

// ── Bitta kamera oynasi ───────────────────────────────────────────────────────
function CameraPane({ wsUrl, title, label, cameraReady }) {
  const { t } = useTranslation();
  const imgRef = useRef(null);
  const wsRef  = useRef(null);
  const [status, setStatus] = useState('connecting');
  const [faces,  setFaces]  = useState([]);
  const [frameSz, setFrameSz] = useState({ fw: 1280, fh: 720 });

  useEffect(() => {
    if (!cameraReady) {
      setStatus('connecting');
      return;
    }

    let active = true;

    const connect = () => {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => { if (active) setStatus('connecting'); };

      ws.onmessage = (event) => {
        if (!active) return;
        try {
          const msg = JSON.parse(event.data);
          if (msg.error)   { setStatus('error');  return; }
          if (msg.waiting) { setStatus('connecting'); return; }
          if (msg.frame && imgRef.current) {
            imgRef.current.src = `data:image/jpeg;base64,${msg.frame}`;
            setStatus('live');
          }
          if (msg.faces !== undefined) setFaces(msg.faces);
          if (msg.fw && msg.fh) setFrameSz({ fw: msg.fw, fh: msg.fh });
        } catch (e) {}
      };

      ws.onerror = () => { if (active) setStatus('error'); };
      ws.onclose = () => {
        if (active) {
          setStatus('connecting');
          setTimeout(connect, 2000);
        }
      };
    };

    connect();

    return () => {
      active = false;
      if (wsRef.current) wsRef.current.close();
    };
  }, [cameraReady, wsUrl]);

  return (
    <div className="flex-1 min-w-0">
      {/* Sarlavha */}
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm font-semibold text-slate-200">{title}</p>
        {status === 'live' && (
          <span className="flex items-center gap-1 text-[10px] bg-black bg-opacity-60 text-white px-2 py-0.5 rounded-full">
            <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse"></span>
            JONLI
          </span>
        )}
      </div>

      {/* Video oyna */}
      <div
        className="relative bg-black rounded-xl overflow-hidden w-full"
        style={{ aspectRatio: '16/9' }}
      >
        <img
          ref={imgRef}
          alt={`${title} stream`}
          className="w-full h-full object-contain"
          style={{ display: status === 'live' ? 'block' : 'none' }}
        />

        {/* Yuz to'rtburchaklari */}
        {status === 'live' && faces.map((f, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left:   `${(f.x1 / frameSz.fw) * 100}%`,
              top:    `${(f.y1 / frameSz.fh) * 100}%`,
              width:  `${((f.x2 - f.x1) / frameSz.fw) * 100}%`,
              height: `${((f.y2 - f.y1) / frameSz.fh) * 100}%`,
              border: `2px solid ${f.is_known ? '#22c55e' : '#ef4444'}`,
              borderRadius: '4px',
              pointerEvents: 'none',
            }}
          >
            <span style={{
              position: 'absolute', top: '-22px', left: '0',
              background: f.is_known ? '#22c55e' : '#ef4444',
              color: '#fff', fontSize: '11px', padding: '1px 6px',
              borderRadius: '4px', whiteSpace: 'nowrap',
            }}>
              {f.label} {f.is_known ? `(${(f.confidence * 100).toFixed(0)}%)` : ''}
            </span>
          </div>
        ))}

        {/* Kutish / xato holati */}
        {status !== 'live' && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
            <div className="text-center text-slate-400">
              <span className="text-4xl mb-2 block">
                {status === 'connecting' ? '⏳' : '📷'}
              </span>
              <p className="text-xs">
                {!cameraReady
                  ? 'Kamera ishga tushirilmoqda...'
                  : status === 'connecting'
                    ? t('camera_loading')
                    : t('camera_error')
                }
              </p>
              {status === 'error' && cameraReady && (
                <button
                  onClick={() => {
                    setStatus('connecting');
                    if (wsRef.current) wsRef.current.close();
                  }}
                  className="mt-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded-lg text-xs"
                >
                  {t('retry')}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Label (KELDI / KETDI) */}
      <p className="text-center text-xs text-slate-400 mt-1.5">{label}</p>
    </div>
  );
}

// ── Ikkala kamera modali ──────────────────────────────────────────────────────
function LiveCameraView({ onClose, cameraReady }) {
  const webcamRef = useRef(null);

  return (
    <div className="bg-slate-800 rounded-xl shadow-lg p-5 w-full mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-slate-100">📹 Jonli kuzatuv</h2>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-300 text-2xl">✕</button>
      </div>

      {/* Ikkita kamera yonma-yon */}
      <div className="flex gap-4">
        <CameraPane
          wsUrl="ws://localhost:8000/api/camera/stream/ezviz_0"
          title="📷 Ezviz (Kirish)"
          label="⬆️ KELDI — maktabga kirish"
          cameraReady={cameraReady}
        />
        <CameraPane
          wsUrl="ws://localhost:8000/api/camera/stream/webcam_0"
          title="💻 Webcam (Chiqish)"
          label="⬇️ KETDI — maktabdan chiqish"
          cameraReady={cameraReady}
        />
      </div>

      {/* To'xtatish tugmasi */}
      <div className="flex gap-3 mt-4">
        <button
          onClick={onClose}
          className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl text-base font-medium"
        >
          To'xtatish
        </button>
        <button
          onClick={() => {
            // Webcam screenshot
            const img = webcamRef.current;
            if (img && img.src.startsWith('data:')) {
              const link = document.createElement('a');
              link.download = `screenshot_${Date.now()}.jpg`;
              link.href = img.src;
              link.click();
            }
          }}
          className="bg-slate-700 hover:bg-slate-700 text-slate-300 p-3 rounded-xl"
          title="Screenshot"
        >
          <span className="text-2xl">📸</span>
        </button>
      </div>
    </div>
  );
}

function LogRow({ log }) {
  const [showImg, setShowImg] = React.useState(false);

  const studentName = log.student_name
    || (log.student_id === 0 ? "Noma'lum" : `O'quvchi #${log.student_id}`);

  const faceImg = log.face_img || null;

  return (
    <>
      <div
        className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-900 transition-colors cursor-pointer"
        onClick={() => faceImg && setShowImg(true)}
      >
        <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 border border-slate-700 bg-slate-700 flex items-center justify-center">
          {faceImg ? (
            <img src={faceImg.startsWith('http') ? faceImg : `data:image/jpeg;base64,${faceImg}`} alt="yuz" className="w-full h-full object-contain" />
          ) : (
            <span className="text-sm">{log.direction === 'entry' ? '⬆️' : '⬇️'}</span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-slate-100 text-xs truncate">{studentName}</p>
          <p className="text-[10px] text-slate-400">{log.camera_id || 'kamera'}</p>
        </div>
        <span className={`text-[11px] px-2.5 py-1 rounded-md font-semibold flex-shrink-0 ${
          log.direction === 'entry' ? 'text-green-300' : 'text-orange-300'
        }`}>
          {log.direction === 'entry' ? '→] Keldi' : '[→ Ketdi'}
        </span>
        <span className="text-[10px] font-mono text-slate-400 flex-shrink-0">
          {new Date(log.timestamp).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>

      {showImg && faceImg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.7)' }}
          onClick={() => setShowImg(false)}
        >
          <div className="bg-slate-800 rounded-2xl p-8 shadow-2xl text-center max-w-md w-full mx-4">
            <img
              src={faceImg.startsWith('http') ? faceImg : `data:image/jpeg;base64,${faceImg}`}
              alt="yuz"
              className="w-80 h-80 object-cover rounded-2xl mx-auto mb-4 border-2 border-slate-700"
            />
            <p className="font-bold text-slate-100 text-base">{studentName}</p>
            <p className="text-xs text-slate-400 mt-1">
              {log.direction === 'entry' ? '→] Keldi' : '[→ Ketdi'} —{' '}
              {new Date(log.timestamp).toLocaleTimeString('uz-UZ')}
            </p>
            <button
              onClick={() => setShowImg(false)}
              className="mt-3 bg-slate-700 hover:bg-slate-700 text-slate-300 px-6 py-2 rounded-xl text-sm"
            >
              Yopish
            </button>
          </div>
        </div>
      )}
    </>
  );
}

const LANGS = [
  { code: 'uz', flag: '🇺🇿', label: "O'zbek" },
  { code: 'ru', flag: '🇷🇺', label: 'Русский' },
  { code: 'en', flag: '🇬🇧', label: 'English' },
];

function LangDropdown() {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);
  const current = LANGS.find(l => l.code === i18n.language) || LANGS[0];

  React.useEffect(() => {
    function handler(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 bg-slate-800 border border-slate-700 px-3 py-2 rounded-xl text-sm font-medium shadow-sm hover:bg-slate-900 transition-all"
      >
        <span>{current.flag}</span>
        <span>{current.label}</span>
        <span className="text-slate-400">▾</span>
      </button>
      {open && (
        <div className="absolute right-0 mt-2 bg-slate-800 border border-slate-700 rounded-xl shadow-lg z-50 min-w-[140px] py-1">
          {LANGS.map(lang => (
            <button
              key={lang.code}
              onClick={() => { i18n.changeLanguage(lang.code); setOpen(false); }}
              className={`w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-slate-900 transition-colors ${
                lang.code === i18n.language ? 'text-blue-400 font-medium' : 'text-slate-200'
              }`}
            >
              <span>{lang.flag}</span>
              <span>{lang.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Dashboard() {
  const { t } = useTranslation();
  const [summary,          setSummary]          = useState(null);
  const [logs,             setLogs]             = useState([]);
  const [showLiveCamera,   setShowLiveCamera]   = useState(false);
  const [loading,          setLoading]          = useState(true);
  const [lastUpdate,       setLastUpdate]       = useState(new Date());
  const [cameraRunning,    setCameraRunning]    = useState(false);
  const [cameraReady,      setCameraReady]      = useState(false);
  const [cameraStatus,     setCameraStatus]     = useState('');
  const [clearMessage,     setClearMessage]     = useState('');
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const token   = sessionStorage.getItem('token');
  const wsNotif = useRef(null);

  // ── WebSocket notification ──────────────────────────────────────────────
  useEffect(() => {
    const connectNotif = () => {
      const ws = new WebSocket('ws://localhost:8000/ws/notifications');
      wsNotif.current = ws;

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'attendance') {
            setLogs(prev => {
              const newLog = {
                id:               Date.now(),
                student_id:       msg.student_id,
                student_name:     msg.name,
                direction:        msg.direction,
                camera_id:        msg.camera_id,
                confidence_score: msg.confidence / 100,
                face_img:         msg.face_img,
                db_photo:         msg.db_photo,
                timestamp:        msg.timestamp,
              };
              const updated = [newLog, ...prev].slice(0, 100);
              try { localStorage.setItem('sg_logs', JSON.stringify(updated)); } catch(e) {}
              return updated;
            });
          }
        } catch (e) {}
      };

      ws.onclose = () => setTimeout(connectNotif, 3000);
    };

    connectNotif();
    return () => { if (wsNotif.current) wsNotif.current.close(); };
  }, []);

  // ── Dastlabki yuklash ───────────────────────────────────────────────────
  useEffect(() => {
    loadData();
    checkCameraStatus();
    const interval = setInterval(() => {
      checkCameraStatus();
      setLastUpdate(new Date());
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const [s, l] = await Promise.all([
        attendanceAPI.getSummary(),
        attendanceAPI.getToday(),
      ]);
      setSummary(s.data);
      setLogs(prev => {
        let saved = [];
        try { saved = JSON.parse(localStorage.getItem('sg_logs') || '[]'); } catch(e) {}
        const dbLogs = l.data.slice(0, 100);
        const all = [...saved, ...dbLogs];
        const seen = new Set();
        const merged = all.filter(x => {
          const key = (x.student_id || x.student_name || '') + '_' + x.timestamp + '_' + (x.direction || '');
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        }).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 100);
        try { localStorage.setItem('sg_logs', JSON.stringify(merged)); } catch(e) {}
        return merged;
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const checkCameraStatus = async () => {
    try {
      const res  = await fetch(`${API_URL}/api/camera/status`);
      const data = await res.json();
      setCameraRunning(data.is_running);
      setCameraReady(data.is_running);
    } catch (e) {}
  };

  const handleStart = async () => {
    setCameraStatus('loading');
    setCameraReady(false);
    setShowLiveCamera(true);
    try {
      const res  = await fetch(`${API_URL}/api/camera/start`, { method: 'POST' });
      const data = await res.json();
      if (data.status === 'started' || data.status === 'already_running') {
        setCameraRunning(true);
        setCameraStatus('running');
        let attempts = 0;
        const waitForModel = setInterval(async () => {
          attempts++;
          try {
            const s = await fetch(`${API_URL}/api/camera/status`);
            const d = await s.json();
            if (d.is_running && d.embeddings > 0) {
              clearInterval(waitForModel);
              setCameraReady(true);
            }
          } catch (e) {}
          if (attempts >= 15) {
            clearInterval(waitForModel);
            setCameraReady(true);
          }
        }, 1000);
      }
    } catch (e) {
      setCameraStatus('error');
      setShowLiveCamera(false);
    }
  };

  const handleStop = async () => {
    try {
      await fetch(`${API_URL}/api/camera/stop`, { method: 'POST' });
    } catch (e) {}
    finally {
      setCameraRunning(false);
      setCameraReady(false);
      setCameraStatus('');
      setShowLiveCamera(false);
    }
  };

  const handleClearLogs = async () => {
    setLoading(true);
    try {
      const response = await axios.delete(`${API_URL}/api/attendance/clear-logs`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setClearMessage(`${response.data.message} (${response.data.deleted_count} ta yozuv)`);
      try { localStorage.removeItem('sg_logs'); } catch(e) {}
      setLogs([]);
      setShowClearConfirm(false);
      setTimeout(() => setClearMessage(''), 3000);
    } catch (error) {
      setClearMessage('Xato: ' + (error.response?.data?.detail || error.message));
      setTimeout(() => setClearMessage(''), 3000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-900">
      <Sidebar />
      <main className="flex-1 p-4 overflow-auto">

        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold text-slate-100">{t('today')}</h1>
            <p className="text-xs text-slate-400 mt-0.5">
              {t('last_updated')}: {lastUpdate.toLocaleTimeString('uz-UZ')}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <LangDropdown />
            <button
              onClick={loadData}
              className="flex items-center gap-2 bg-slate-800 border border-slate-700 text-slate-300 px-4 py-2 rounded-xl text-sm font-medium hover:bg-slate-900 transition-all"
            >
              {t('refresh')}
            </button>
          </div>
        </div>

        {clearMessage && (
          <div className="mb-4 p-3 rounded-lg bg-green-900 text-green-300">
            {clearMessage}
          </div>
        )}

        {/* BOSHLASH tugmasi */}
        {!showLiveCamera ? (
          <div className="flex flex-col items-center mb-5 gap-2">
            <button
              onClick={handleStart}
              disabled={cameraStatus === 'loading'}
              className={`
                text-white w-44 h-44 rounded-full text-xl font-bold
                flex flex-col items-center justify-center gap-2
                shadow-lg transform transition-all duration-300 border-4
                ${cameraStatus === 'loading'
                  ? 'bg-gray-600 border-gray-500 cursor-wait scale-95'
                  : 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 border-green-300 hover:scale-105'
                }
              `}
            >
              <span className="text-5xl">
                {cameraStatus === 'loading' ? '⏳' : '▶'}
              </span>
              <span className="text-sm">
                {cameraStatus === 'loading' ? 'Yuklanmoqda...' : 'Boshlash'}
              </span>
            </button>
            {cameraStatus === 'error' && (
              <p className="text-red-400 text-xs">Kamera ishga tushmadi. Qayta urinib ko'ring.</p>
            )}
          </div>
        ) : (
          <div className="mb-5">
            <LiveCameraView onClose={handleStop} cameraReady={cameraReady} />
          </div>
        )}

        {/* Statistika */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5">
          <StatCard icon="👨‍🎓" title={t('arrived_today')}  value={summary?.total_entries}   bg="bg-blue-900"   color="bg-blue-900 text-blue-300" />
          <StatCard icon="✅"   title={t('on_time')}        value={summary?.on_time_entries} bg="bg-green-900"  color="bg-green-900 text-green-300" />
          <StatCard icon="⚠️"  title={t('late')}           value={summary?.late_entries}    bg="bg-amber-900"  color="bg-amber-900 text-amber-300" />
          <StatCard icon="🏫"  title={t('in_school')}      value={summary?.still_in_school} bg="bg-purple-900" color="bg-purple-900 text-purple-300" />
        </div>

        {/* Jurnal */}
        <div className="bg-slate-800 rounded-xl shadow-sm p-4 mb-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-100">{t('attendance_journal')}</h2>
            <div className="flex items-center gap-2">
              <span className="text-[10px] bg-green-900 text-green-300 px-2 py-0.5 rounded-full">
                JONLI
              </span>
              <button
                onClick={() => setShowClearConfirm(true)}
                className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded-lg text-[11px]"
              >
                Tozalash
              </button>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-6 text-slate-400">
              <span className="text-xl mb-1 block">⏳</span>
              <p className="text-xs">Yuklanmoqda...</p>
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-6 text-slate-400">
              <p className="text-2xl mb-1">📭</p>
              <p className="text-xs">{t('no_records_today')}</p>
            </div>
          ) : (
            <div className="space-y-1">
              {logs.filter(l => l.student_id !== 0 && l.student_name !== "Noma'lum").map(log => <LogRow key={log.id} log={log} />)}
            </div>
          )}
        </div>

        {/* Kamera holati */}
        <div className="bg-slate-800 rounded-xl shadow-sm p-4">
          <h2 className="text-sm font-bold text-slate-100 mb-3">Kameralar holati</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-3 p-3 bg-slate-900 rounded-lg">
              <span className="text-2xl">📷</span>
              <div>
                <p className="text-xs font-medium text-slate-200">Ezviz (Kirish)</p>
                <p className={`text-[10px] ${cameraRunning ? 'text-green-300' : 'text-slate-400'}`}>
                  {cameraRunning ? 'Ishlayapti' : "To'xtatilgan"}
                </p>
                <p className="text-[10px] text-slate-400">Frontend ko'rsatadi</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-slate-900 rounded-lg">
              <span className="text-2xl">💻</span>
              <div>
                <p className="text-xs font-medium text-slate-200">Webcam (Chiqish)</p>
                <p className={`text-[10px] ${cameraRunning ? 'text-green-300' : 'text-slate-400'}`}>
                  {cameraRunning ? 'Ishlayapti' : "To'xtatilgan"}
                </p>
                <p className="text-[10px] text-slate-400">Frontend ko'rsatadi</p>
              </div>
            </div>
          </div>
        </div>

      </main>

      {showClearConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-slate-800 rounded-xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4 text-red-400">Jurnalni tozalash</h3>
            <p className="text-slate-300 mb-6">
              Bu amal <strong>barcha kirish-chiqish jurnallarini butunlay o'chiradi</strong>.
              Bu amalni qaytarib bo'lmaydi!
            </p>
            <p className="text-slate-400 text-sm mb-6">
              Jami: <strong>{logs.length}</strong> ta yozuv o'chiriladi.
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleClearLogs}
                className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2 rounded-lg font-semibold"
              >
                Ha, tozalash
              </button>
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 bg-slate-600 hover:bg-slate-500 text-slate-200 py-2 rounded-lg"
              >
                Bekor qilish
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
