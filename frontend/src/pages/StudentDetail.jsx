import { useTranslation } from 'react-i18next';
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { studentsAPI, attendanceAPI } from '../services/api';

// ── Kunlik tarix qatori ────────────────────────────────────────────────────
function LogRow({ log }) {
  const { t } = useTranslation();
  const [showImg, setShowImg] = React.useState(false);
  const time = new Date(log.timestamp).toLocaleTimeString('uz-UZ', {
    hour: '2-digit', minute: '2-digit'
  });

  return (
    <>
      {showImg && log.face_img && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.8)' }}
          onClick={() => setShowImg(false)}
        >
          <div className="bg-slate-800 rounded-2xl p-4 shadow-2xl text-center">
            <img
              src={`data:image/jpeg;base64,${log.face_img}`}
              alt="yuz"
              className="w-80 h-80 object-cover rounded-xl mx-auto mb-3"
            />
            <p className="font-bold text-slate-100">
              {log.direction === 'entry' ? '⬆️ Kirdi' : '⬇️ Chiqdi'}
            </p>
            <p className="text-xs text-slate-500 mt-1">{time}</p>
            <button
              onClick={() => setShowImg(false)}
              className="mt-3 bg-slate-700 hover:bg-slate-600 text-slate-300 px-6 py-2 rounded-xl text-sm"
            >
              Yopish
            </button>
          </div>
        </div>
      )}
      <div className="flex items-center gap-4 p-3 rounded-xl hover:bg-slate-900 transition-colors">
        <div
          className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0 border border-slate-700 cursor-pointer"
          onClick={() => log.face_img && setShowImg(true)}
        >
          {log.face_img ? (
            <img
              src={`data:image/jpeg;base64,${log.face_img}`}
              alt="yuz"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className={`w-full h-full flex items-center justify-center ${
              log.direction === 'entry' ? 'bg-green-100' : 'bg-red-100'
            }`}>
              {log.direction === 'entry' ? '⬆️' : '⬇️'}
            </div>
          )}
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-slate-200">
            {log.direction === 'entry' ? t('entry') : t('exit')}
          </p>
          <p className="text-xs text-slate-500">
            {log.camera_id || 'Kamera'} •{' '}
            {log.confidence_score
              ? `${(log.confidence_score * 100).toFixed(0)}% aniqlik`
              : ''}
          </p>
        </div>
        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
          log.status === 'on_time' ? 'bg-green-900 text-green-300' :
          log.status === 'late'    ? 'bg-amber-900 text-amber-300' :
                                     'bg-red-900 text-red-300'
        }`}>
          {log.status === 'on_time' ? t('on_time_label') :
           log.status === 'late' ? t('late_label') : t('early_label')}
        </span>
        <span className="text-sm font-mono text-slate-500 flex-shrink-0">{time}</span>
      </div>
    </>
  );
}

// ── Ma'lumot kartochkasi (kichik) ──────────────────────────────────────────
function InfoCard({ icon, label, value }) {
  return (
    <div className="bg-slate-900 rounded-xl p-4">
      <p className="text-xs text-slate-500 mb-1">{icon} {label}</p>
      <p className="text-sm font-semibold text-slate-200">{value || '—'}</p>
    </div>
  );
}

// ── Asosiy sahifa ──────────────────────────────────────────────────────────
function StudentDetail() {
  const { t } = useTranslation();
  // useParams — URL dagi :id ni olamiz, masalan /students/42 → id = "42"
  const { id } = useParams();
  const navigate = useNavigate();

  const [student, setStudent] = useState(null);
  const [showPhoto, setShowPhoto] = useState(false);
  const [history, setHistory] = useState(null);
  const [days, setDays] = useState(7); // Necha kunlik tarix ko'rsatilsin
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStudent();
  }, [id]);

  useEffect(() => {
    if (student) loadHistory();
  }, [student, days]);

  const loadStudent = async () => {
    try {
      const res = await studentsAPI.getOne(id);
      setStudent(res.data);
    } catch (err) {
      console.error('O\'quvchi topilmadi:', err);
      navigate('/students'); // Topilmasa ro'yxatga qaytamiz
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async () => {
    try {
      const res = await attendanceAPI.getStudentHistory(id, days);
      setHistory(res.data);
    } catch (err) {
      console.error('Tarix yuklanmadi:', err);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen bg-slate-900">
        <Sidebar />
        <main className="flex-1 flex items-center justify-center text-slate-500">
          ⏳ Yuklanmoqda...
        </main>
      </div>
    );
  }

  if (!student) return null;

  // Bugun kelganmi? — oxirgi 24 soatdagi entry yozuvini tekshiramiz
  const todayEntry = history?.logs?.find(l => {
    const logDate = new Date(l.timestamp);
    const today = new Date();
    return l.direction === 'entry' &&
      logDate.toDateString() === today.toDateString();
  });

  return (
    <div className="flex min-h-screen bg-slate-900">
      <Sidebar />

      <main className="flex-1 p-6 overflow-auto">

        {/* ── Orqaga tugmasi va sarlavha ── */}
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate(-1)}
            className="p-2 hover:bg-slate-800 rounded-xl transition-colors text-slate-500 hover:text-slate-300">
            {t('back')}
          </button>
          <div className="w-px h-5 bg-gray-200" />
          <h1 className="text-xl font-bold text-slate-100">{t('student_info')}</h1>
        </div>

        <div className="grid grid-cols-3 gap-6">

          {/* ── Chap ustun: shaxsiy ma'lumotlar ── */}
          <div className="col-span-1 space-y-4">

            {/* Profil kartochkasi */}
            <div className="bg-slate-800 rounded-2xl p-6 shadow-slate-900 text-center">
              {/* Avatar — rasm yoki birinchi harf */}
              {showPhoto && student.photo_path && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center"
                  style={{ background: 'rgba(0,0,0,0.8)' }}
                  onClick={() => setShowPhoto(false)}
                >
                  <div className="relative">
                    <img
                      src={`http://localhost:8000${student.photo_path}`}
                      alt={student.full_name}
                      className="max-w-sm max-h-96 rounded-2xl object-cover shadow-2xl"
                    />
                    <button
                      onClick={() => setShowPhoto(false)}
                      className="absolute top-2 right-2 bg-slate-800 rounded-full w-8 h-8 flex items-center justify-center text-slate-300 hover:bg-slate-700 shadow"
                    >✕</button>
                  </div>
                </div>
              )}
              <div
                className="w-20 h-20 rounded-full mx-auto mb-4 overflow-hidden border-2 border-blue-200 cursor-pointer hover:opacity-80 transition-opacity"
                onClick={() => student.photo_path && setShowPhoto(true)}
              >
                {student.photo_path ? (
                  <img
                    src={`http://localhost:8000${student.photo_path}`}
                    alt={student.full_name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.nextSibling.style.display = 'flex';
                    }}
                  />
                ) : null}
                <div
                  className="w-full h-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-3xl font-bold"
                  style={{ display: student.photo_path ? 'none' : 'flex' }}
                >
                  {student.full_name[0]}
                </div>
              </div>
              <h2 className="text-lg font-bold text-slate-100">{student.full_name}</h2>
              <p className="text-slate-500 text-sm mt-1">
                {student.class_name ? `${student.class_name} ${t("class")}` : t('no_class')}
              </p>

              {/* Bugun kelganmi? */}
              <div className={`mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${
                todayEntry
                  ? 'bg-green-900 text-green-300'
                  : 'bg-slate-700 text-slate-400'
              }`}>
                <div className={`w-1.5 h-1.5 rounded-full ${
                  todayEntry ? 'bg-green-9000' : 'bg-gray-400'
                }`} />
                {todayEntry
                  ? `${t("came_today")} — ${new Date(todayEntry.timestamp).toLocaleTimeString('uz-UZ', {hour:'2-digit', minute:'2-digit'})}`
                  : 'Bugun hali kelmadi'}
              </div>
            </div>

            {/* Jadval va maktab ma'lumotlari */}
            <div className="bg-slate-800 rounded-2xl p-5 shadow-slate-900">
              <p className="text-xs font-semibold text-slate-500 uppercase mb-3">
                {t('schedule')}
              </p>
              <div className="space-y-2">
                <InfoCard icon="🕐" label={t("arrival_time")}
                  value={student.expected_arrival_time} />
                <InfoCard icon="🕐" label={t("departure_time")}
                  value={student.expected_departure_time} />
                <InfoCard icon="🎒" label={t("student_id")}
                  value={student.student_id_number} />
              </div>
            </div>

            {/* Ota-ona ma'lumotlari */}
            <div className="bg-slate-800 rounded-2xl p-5 shadow-slate-900">
              <p className="text-xs font-semibold text-slate-500 uppercase mb-3">
                {t('parent_info')}
              </p>
              <div className="space-y-2">
                <InfoCard icon="👤" label={t("full_name")}
                  value={student.parent_name} />
                <InfoCard icon="📞" label={t("parent_phone")}
                  value={student.parent_phone} />
                <InfoCard icon="✈️" label="Telegram"
                  value={student.telegram_chat_id
                    ? `ID: ${student.telegram_chat_id}`
                    : t('not_connected')} />
              </div>
            </div>
          </div>

          {/* ── O'ng ustun: tarix va statistika ── */}
          <div className="col-span-2 space-y-4">

            {/* Statistika qatori */}
            {history && (
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-slate-800 rounded-2xl p-5 shadow-slate-900 text-center">
                  <p className="text-3xl font-bold text-blue-600">
                    {history.total_entries}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {days} {t('days_ago')}
                  </p>
                </div>
                <div className="bg-slate-800 rounded-2xl p-5 shadow-slate-900 text-center">
                  <p className="text-3xl font-bold text-amber-500">
                    {history.late_count}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">{t('late_label')}</p>
                </div>
                <div className="bg-slate-800 rounded-2xl p-5 shadow-slate-900 text-center">
                  <p className="text-3xl font-bold text-green-600">
                    {history.total_entries > 0
                      ? `${Math.round(((history.total_entries - history.late_count) / history.total_entries) * 100)}%`
                      : '—'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">{t('on_time_label')}</p>
                </div>
              </div>
            )}

            {/* Tarix paneli */}
            <div className="bg-slate-800 rounded-2xl shadow-slate-900 p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-100">{t('attendance_history')}</h3>

                {/* Necha kunlik tarix ko'rsatilsin */}
                <div className="flex gap-1 bg-slate-100 rounded-xl p-1">
                  {[7, 14, 30].map(d => (
                    <button key={d} onClick={() => setDays(d)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        days === d
                          ? 'bg-slate-800 text-blue-600 shadow-slate-900'
                          : 'text-slate-500 hover:text-slate-300'
                      }`}>
                      {d} {t('days_short')}
                    </button>
                  ))}
                </div>
              </div>

              {!history || history.logs.length === 0 ? (
                <div className="text-center py-10 text-slate-500">
                  <p className="text-3xl mb-2">📭</p>
                  <p className="text-sm">Bu davrda yozuv yo'q</p>
                </div>
              ) : (
                <div className="space-y-1 max-h-96 overflow-y-auto">
                  {history.logs.map(log => (
                    <LogRow key={log.id} log={log} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default StudentDetail;