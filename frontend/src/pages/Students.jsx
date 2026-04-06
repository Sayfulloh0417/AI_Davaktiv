import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { studentsAPI, schoolsAPI } from '../services/api';
import { useTranslation } from 'react-i18next';


// ── Toast Notification ────────────────────────────────────────────────────
function Toast({ message, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <div className="fixed top-5 right-5 z-50 bg-green-9000 text-white px-5 py-3 rounded-xl shadow-lg flex items-center gap-3 animate-bounce">
      <span className="text-xl">✅</span>
      <span className="font-medium text-sm">{message}</span>
      <button onClick={onClose} className="ml-2 text-white hover:text-green-100 text-lg">✕</button>
    </div>
  );
}

// ── O'quvchi qo'shish/tahrirlash modali ────────────────────────────────────
function StudentModal({ student, schools, onSave, onClose }) {
  const { t } = useTranslation();
  const isEdit = !!student; // Tahrirlashmi yoki yangi qo'shishmi?
  const [form, setForm] = useState({
    full_name: student?.full_name || '',
    student_id_number: student?.student_id_number || '',
    class_name: student?.class_name || '',
    school_id: student?.school_id || (schools[0]?.id || ''),
    expected_arrival_time: student?.expected_arrival_time || '08:00',
    expected_departure_time: student?.expected_departure_time || '13:00',
    parent_name: student?.parent_name || '',
    parent_phone: student?.parent_phone || '',
    parent_telegram_username: student?.parent_telegram_username || '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(student?.photo_url || null);

  // Forma maydonini yangilash uchun yordamchi funksiya
  const update = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  const handleSave = async () => {
    console.log("SAVE BOSILDI", form, "isEdit:", isEdit);
    if (!form.full_name) {
      setError("To'liq ism majburiy.");
      return;
    }
    if (!form.class_name) {
      setError("Sinf majburiy.");
      return;
    }
    if (!form.school_id) {
      setError("Maktab majburiy.");
      return;
    }
    if (!form.parent_name) {
      setError("Ota-ona ismi majburiy.");
      return;
    }
    if (!form.parent_phone) {
      setError("Ota-ona telefoni majburiy.");
      return;
    }
    if (!isEdit && !form.parent_telegram_username) {
      setError("Telegram username majburiy.");
      return;
    }
    if (!photoFile && !student?.photo_path) {
      setError("Foto yuklash majburiy.");
      return;
    }
    setLoading(true);
    try {
      let savedStudent;
      if (isEdit) {
        await studentsAPI.update(student.id, {...form, school_id: parseInt(form.school_id)});
        savedStudent = { id: student.id };
        onSave();
        onClose();
        window.location.reload();
        return;
      } else {
        const res = await studentsAPI.create({ ...form, school_id: parseInt(form.school_id) });
        savedStudent = res.data;
      }

      // Foto yuklash
      if (photoFile && savedStudent?.id) {
        try {
          await studentsAPI.uploadPhoto(savedStudent.id, photoFile);
        } catch (photoErr) {
          console.error('Foto yuklashda xato:', photoErr);
        }
      }

      onSave();
      onClose();
    } catch (err) {
      console.error('XATO:', err.response?.data, err.message);
      setError(err.response?.data?.detail || 'Xato yuz berdi.');
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-2xl w-full max-w-lg shadow-2xl max-h-screen overflow-y-auto">
        <div className="p-6 border-b border-slate-700">
          <h3 className="text-lg font-bold text-slate-100">
            {isEdit ? t("edit_student") : t("add_student")}
          </h3>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="bg-red-900 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm">
              ⚠️ {error}
            </div>
          )}

          {/* Foto yuklash */}
          <div className="flex flex-col items-center gap-2">
            <label htmlFor="photo-upload" className="cursor-pointer">
              <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-dashed border-blue-300 bg-blue-900 flex items-center justify-center hover:bg-blue-100 transition-colors">
                {photoPreview ? (
                  <img src={photoPreview} alt="preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center">
                    <span className="text-3xl block">📷</span>
                    <span className="text-[10px] text-blue-400">Foto yuklash</span>
                  </div>
                )}
              </div>
            </label>
            <input
              id="photo-upload"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoChange}
            />
            {photoPreview && (
              <button
                onClick={() => { setPhotoFile(null); setPhotoPreview(null); }}
                className="text-xs text-red-400 hover:text-red-600"
              >
                Rasmni o'chirish
              </button>
            )}
          </div>

          {/* Asosiy ma'lumotlar */}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="text-xs font-medium text-slate-400 mb-1 block">
                To'liq ismi *
              </label>
              <input value={form.full_name}
                onChange={e => update('full_name', e.target.value)}
                placeholder="Abdullayev Abdulloh"
                className="w-full border border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-400 mb-1 block">
                ID raqam
              </label>
              <input value={form.student_id_number}
                onChange={e => update('student_id_number', e.target.value)}
                placeholder="2024-001"
                className="w-full border border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-400 mb-1 block">
                Sinfi
              </label>
              <input value={form.class_name}
                onChange={e => update('class_name', e.target.value)}
                placeholder="5-A"
                className="w-full border border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Maktab tanlash */}
          <div>
            <label className="text-xs font-medium text-slate-400 mb-1 block">
              Maktab *
            </label>
            <select value={form.school_id}
              onChange={e => update('school_id', e.target.value)}
              className="w-full border border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {schools.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          {/* Vaqt jadvali */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-400 mb-1 block">
                {t("arrival_time")}
              </label>
              <input type="time" value={form.expected_arrival_time}
                onChange={e => update('expected_arrival_time', e.target.value)}
                className="w-full border border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-400 mb-1 block">
                {t("departure_time")}
              </label>
              <input type="time" value={form.expected_departure_time}
                onChange={e => update('expected_departure_time', e.target.value)}
                className="w-full border border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Ota-ona ma'lumotlari */}
          <div className="border-t border-slate-700 pt-4">
            <p className="text-xs font-semibold text-slate-400 uppercase mb-3">
              Ota-ona ma'lumotlari
            </p>
            <div className="space-y-3">
              <input value={form.parent_name}
                onChange={e => update('parent_name', e.target.value)}
                placeholder="Ota-ona ismi"
                className="w-full border border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input value={form.parent_phone}
                onChange={e => update('parent_phone', e.target.value)}
                placeholder="+998 90 123 45 67"
                className="w-full border border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input value={form.parent_telegram_username}
                onChange={e => update('parent_telegram_username', e.target.value)}
                placeholder="@username (masalan: @john_doe)"
                className="w-full border border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-slate-700 flex gap-3">
          <button onClick={onClose}
            className="flex-1 border border-slate-700 text-slate-300 py-2.5 rounded-xl text-sm hover:bg-slate-900">
            Bekor qilish
          </button>
          <button onClick={handleSave} disabled={loading}
            className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm hover:bg-blue-700 disabled:opacity-50">
            {loading ? '⏳ Saqlanmoqda...' : isEdit ? '✏️ Saqlash' : '➕ Qo\'shish'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── O'chirish tasdiqlash modali ────────────────────────────────────────────
function DeleteModal({ student, onConfirm, onClose }) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    setLoading(true);
    await onConfirm();
    setLoading(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-slate-800 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
        <div className="text-center mb-4">
          <span className="text-5xl">⚠️</span>
          <h3 className="text-lg font-bold text-slate-100 mt-3">O'chirishni tasdiqlang</h3>
          <p className="text-slate-400 text-sm mt-2">
            <span className="font-semibold text-slate-200">{student.full_name}</span> ni
            o'chirishni xohlaysizmi? Kirish-chiqish tarixi saqlanib qoladi.
          </p>
        </div>
        <div className="flex gap-3">
          <button onClick={onClose}
            className="flex-1 border border-slate-700 text-slate-300 py-2.5 rounded-xl text-sm">
            Bekor qilish
          </button>
          <button onClick={handleDelete} disabled={loading}
            className="flex-1 bg-red-9000 text-white py-2.5 rounded-xl text-sm hover:bg-red-600">
            {loading ? '⏳...' : "🗑️ O'chirish"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Asosiy O'quvchilar sahifasi ────────────────────────────────────────────
function Students() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const wsRef = useRef(null);
  const [search, setSearch] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editStudent, setEditStudent] = useState(null);
  const [deleteStudent, setDeleteStudent] = useState(null);

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    const ws = new WebSocket('ws://localhost:8000/ws/notifications');
    wsRef.current = ws;
    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === 'embedding_ready') {
          setToast(msg.message);
          loadAll();
        }
      } catch {}
    };
    return () => ws.close();
  }, []);

  const loadAll = async () => {
    try {
      const [studentsRes, schoolsRes] = await Promise.all([
        studentsAPI.getAll(),
        schoolsAPI.getAll(),
      ]);
      setStudents(studentsRes.data);
      setSchools(schoolsRes.data);
    } catch (err) {
      console.error('Xato:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (student) => {
    await studentsAPI.delete(student.id);
    await loadAll();
    setToast(`"${student.full_name}" bazadan to'liq o'chirib tashlandi!`);
  };

  // Qidiruv va filtrlash — faqat frontend da, serverga so'rov yubormasdan
  // Bu tezroq ishlaydi va server yukini kamaytiradi
  const filtered = students.filter(s => {
    const matchSearch = s.full_name.toLowerCase().includes(search.toLowerCase()) ||
      (s.student_id_number || '').toLowerCase().includes(search.toLowerCase());
    const matchClass = filterClass ? s.class_name === filterClass : true;
    return matchSearch && matchClass;
  });

  // Mavjud sinflar ro'yxatini o'quvchilardan dinamik olamiz
  const classes = [...new Set(students.map(s => s.class_name).filter(Boolean))].sort();

  return (
    <div className="flex min-h-screen bg-slate-900">
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      <Sidebar />

      <main className="flex-1 p-6 overflow-auto">

        {/* ── Sarlavha ── */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">{t("students")}</h1>
            <p className="text-slate-400 text-sm mt-0.5">
              Jami {students.length} {t("total_students")}
            </p>
          </div>
          <button onClick={() => setShowAddModal(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-medium shadow-slate-900 flex items-center gap-2">
            {t("add_student")}
          </button>
        </div>

        {/* ── Qidiruv va filtrlash ── */}
        <div className="flex gap-3 mb-5">
          <div className="flex-1 relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={t("search")}               className="w-full pl-10 pr-4 py-2.5 border border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-800"
            />
          </div>
          {classes.length > 0 && (
            <select value={filterClass}
              onChange={e => setFilterClass(e.target.value)}
              className="border border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-800">
              <option value="">{t("all_classes")}</option>
              {classes.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          )}
        </div>

        {/* ── O'quvchilar jadvali ── */}
        <div className="bg-slate-800 rounded-2xl shadow-slate-900 overflow-hidden">
          {loading ? (
            <div className="text-center py-16 text-slate-400">
              ⏳ Yuklanmoqda...
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <p className="text-4xl mb-3">👨‍🎓</p>
              <p className="font-medium">O'quvchi topilmadi</p>
              <p className="text-sm mt-1">{t("no_students_found")}</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="bg-slate-900 text-left text-xs font-semibold text-slate-400 uppercase tracking-wide">
                  <th className="px-6 py-4">{t("students")}</th>
                  <th className="px-6 py-4">Maktab</th>
                  <th className="px-6 py-4">{t("class")}</th>
                  <th className="px-6 py-4">{t("schedule")}</th>
                  <th className="px-6 py-4">{t("parent_info")}</th>
                  <th className="px-6 py-4">Telegram</th>
                  <th className="px-6 py-4">{t("edit_student")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {filtered.map(student => (
                  <tr key={student.id}
                    onClick={() => navigate(`/students/${student.id}`)}
                    className="hover:bg-blue-900 cursor-pointer transition-colors">

                    {/* Ism va ID */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0 border border-slate-700">
                          {student.photo_path ? (
                            <img
                              src={`http://localhost:8000${student.photo_path}`}
                              alt={student.full_name}
                              className="w-full h-full object-cover"
                              onError={(e) => { e.target.style.display='none'; e.target.nextSibling.style.display='flex'; }}
                            />
                          ) : null}
                          <div className={`w-full h-full bg-gradient-to-br from-blue-400 to-blue-600 items-center justify-center text-white font-bold text-sm ${student.photo_path ? 'hidden' : 'flex'}`}>
                            {student.full_name[0]}
                          </div>
                        </div>
                        <div>
                          <p className="font-semibold text-slate-100 text-sm">
                            {student.full_name}
                          </p>
                          <p className="text-xs text-slate-400">
                            #{student.student_id_number || student.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Maktab */}
                    <td className="px-6 py-4">
                      <span className="text-sm text-slate-300">
                        {student.school?.name || '—'}
                      </span>
                    </td>
                    {/* Sinf */}
                    <td className="px-6 py-4">
                      {student.class_name ? (
                        <span className="bg-slate-700 text-slate-300 px-2.5 py-1 rounded-lg text-xs font-medium">
                          {student.class_name}
                        </span>
                      ) : (
                        <span className="text-gray-300 text-sm">—</span>
                      )}
                    </td>

                    {/* Vaqt jadvali */}
                    <td className="px-6 py-4 text-sm text-slate-400">
                      {student.expected_arrival_time && student.expected_departure_time ? (
                        <span className="font-mono">
                          {student.expected_arrival_time} – {student.expected_departure_time}
                        </span>
                      ) : (
                        <span className="text-gray-300">Belgilanmagan</span>
                      )}
                    </td>

                    {/* Ota-ona */}
                    <td className="px-6 py-4">
                      <p className="text-sm text-slate-200">{student.parent_name || '—'}</p>
                      <p className="text-xs text-slate-400">{student.parent_phone || ''}</p>
                    </td>

                    {/* Telegram holati */}
                    <td className="px-6 py-4">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                        student.telegram_chat_id
                          ? 'bg-green-900 text-green-300'
                          : 'bg-slate-700 text-slate-400'
                      }`}>
                        {student.telegram_chat_id ? '✓ Telegram' : 'Telegram yo\'q'}
                      </span>
                    </td>

                    {/* Amallar — e.stopPropagation() bilan qator bosilishini to'xtatamiz */}
                    <td className="px-6 py-4" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setEditStudent(student)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-900 rounded-lg transition-colors"
                          title={t("edit_student")}>
                          ✏️
                        </button>
                        <button
                          onClick={() => setDeleteStudent(student)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-900 rounded-lg transition-colors"
                          title={t("delete_student")}>
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      {/* Modallar */}
      {showAddModal && (
        <StudentModal
          schools={schools}
          onSave={loadAll}
          onClose={() => setShowAddModal(false)}
        />
      )}
      {editStudent && (
        <StudentModal
          student={editStudent}
          schools={schools}
          onSave={loadAll}
          onClose={() => setEditStudent(null)}
        />
      )}
      {deleteStudent && (
        <DeleteModal
          student={deleteStudent}
          onConfirm={() => handleDelete(deleteStudent)}
          onClose={() => setDeleteStudent(null)}
        />
      )}
    </div>
  );
}

export default Students;