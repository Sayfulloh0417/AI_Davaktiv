import { useTranslation } from 'react-i18next';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { schoolsAPI } from '../services/api';

function Schools() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editSchool, setEditSchool] = useState(null);
  const [deleteSchool, setDeleteSchool] = useState(null);
  const [form, setForm] = useState({ name: '', address: '', phone: '' });

  useEffect(() => { loadSchools(); }, []);

  const loadSchools = async () => {
    try {
      setLoading(true);
      const res = await schoolsAPI.getAll();
      setSchools(res.data || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const openAdd = () => { setForm({ name: '', address: '', phone: '' }); setEditSchool(null); setShowModal(true); };
  const openEdit = (e, s) => {
    e.stopPropagation();
    setForm({ name: s.name, address: s.address || '', phone: s.phone || '' });
    setEditSchool(s);
    setShowModal(true);
  };
  const openDelete = (e, s) => {
    e.stopPropagation();
    setDeleteSchool(s);
  };

  const handleSave = async () => {
    try {
      if (editSchool) await schoolsAPI.update(editSchool.id, form);
      else await schoolsAPI.create(form);
      setShowModal(false);
      loadSchools();
    } catch (e) { console.error(e); }
  };

  const handleDelete = async () => {
    try {
      await schoolsAPI.delete(deleteSchool.id);
      setDeleteSchool(null);
      loadSchools();
    } catch (e) { console.error(e); }
  };

  return (
    <div className="flex min-h-screen bg-slate-900">
      <Sidebar />
      <div className="flex-1 p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-100">🏫 Maktablar</h1>
            <p className="text-sm text-slate-400 mt-1">Jami {schools.length} ta maktab</p>
          </div>
          <button onClick={openAdd} className="bg-blue-600 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-blue-700 transition-colors">
            + Yangi maktab
          </button>
        </div>

        {/* Maktablar grid */}
        {loading ? (
          <div className="text-center py-20 text-slate-400">Yuklanmoqda...</div>
        ) : schools.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <span className="text-6xl block mb-4">🏫</span>
            <p>Hali maktab qo'shilmagan</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {schools.map(school => (
              <div
                key={school.id}
                onClick={() => navigate(`/schools/${school.id}`)}
                className="bg-slate-800 rounded-2xl shadow-slate-900 border border-slate-700 p-6 hover:shadow-md hover:border-blue-500 transition-all cursor-pointer"
              >
                {/* Maktab header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center text-2xl">🏫</div>
                  <div className="flex gap-2">
                    <button onClick={(e) => openEdit(e, school)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-900 rounded-lg transition-colors">✏️</button>
                    <button onClick={(e) => openDelete(e, school)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-900 rounded-lg transition-colors">🗑️</button>
                  </div>
                </div>

                <h2 className="font-bold text-slate-100 text-lg mb-1">{school.name}</h2>
                {school.address && <p className="text-sm text-slate-400 mb-1">📍 {school.address}</p>}
                {school.phone && <p className="text-sm text-slate-400 mb-4">📞 {school.phone}</p>}

                {/* Statistika */}
                <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-700">
                  <div className="bg-blue-900 rounded-xl p-3 text-center">
                    <p className="text-2xl font-bold text-blue-600">{school.student_count || 0}</p>
                    <p className="text-xs text-slate-400 mt-1">O'quvchilar</p>
                  </div>
                  <div className="bg-green-900 rounded-xl p-3 text-center">
                    <p className="text-2xl font-bold text-green-600">{school.today_count || 0}</p>
                    <p className="text-xs text-slate-400 mt-1">Bugun keldi</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add/Edit Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
            <div className="bg-slate-800 rounded-2xl shadow-xl p-8 w-full max-w-md">
              <h2 className="text-xl font-bold text-slate-100 mb-6">{editSchool ? 'Maktabni tahrirlash' : 'Yangi maktab'}</h2>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-300 mb-1 block">Maktab nomi *</label>
                  <input value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                    placeholder="1-sonli Maktab" className="w-full border border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-300 mb-1 block">Manzil</label>
                  <input value={form.address} onChange={e => setForm({...form, address: e.target.value})}
                    placeholder="Toshkent, Chilonzor tumani" className="w-full border border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-300 mb-1 block">Telefon</label>
                  <input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})}
                    placeholder="+998 90 123 45 67" className="w-full border border-slate-700 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setShowModal(false)} className="flex-1 py-2.5 border border-slate-700 rounded-xl text-slate-300 hover:bg-slate-900 transition-colors">Bekor qilish</button>
                <button onClick={handleSave} className="flex-1 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium">Saqlash</button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Modal */}
        {deleteSchool && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
            <div className="bg-slate-800 rounded-2xl shadow-xl p-8 w-full max-w-sm text-center">
              <span className="text-5xl mb-4 block">🗑️</span>
              <h2 className="text-xl font-bold text-slate-100 mb-2">O'chirishni tasdiqlang</h2>
              <p className="text-slate-400 mb-6"><b>{deleteSchool.name}</b> ni o'chirishni xohlaysizmi?</p>
              <div className="flex gap-3">
                <button onClick={() => setDeleteSchool(null)} className="flex-1 py-2.5 border border-slate-700 rounded-xl text-slate-300 hover:bg-slate-900">Bekor qilish</button>
                <button onClick={handleDelete} className="flex-1 py-2.5 bg-red-600 text-white rounded-xl hover:bg-red-700 font-medium">O'chirish</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Schools;
