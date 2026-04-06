import { useTranslation } from 'react-i18next';
import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = 'http://localhost:8000';

const Attendance = () => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [message, setMessage] = useState('');

    // Jurnallarni yuklash
    const fetchLogs = async () => {
        setLoading(true);
        try {
            const token = sessionStorage.getItem('token');
            const response = await axios.get(`${API_URL}/api/attendance/today`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setLogs(response.data);
        } catch (error) {
            console.error('Xato:', error);
            setMessage('❌ Jurnallarni yuklashda xato');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLogs();
    }, []);

    // Barcha jurnallarni tozalash
    const clearAllLogs = async () => {
        setLoading(true);
        try {
            const token = sessionStorage.getItem('token');
            const response = await axios.delete(`${API_URL}/api/attendance/clear-logs`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setMessage(`✅ ${response.data.message} (${response.data.deleted_count} ta yozuv)`);
            fetchLogs(); // Jadvalni yangilash
            setShowConfirm(false);
        } catch (error) {
            setMessage('❌ Jurnalni tozalashda xato: ' + (error.response?.data?.detail || error.message));
        } finally {
            setLoading(false);
        }
    };

    // Bir o'quvchini jurnalini tozalash
    const clearStudentLogs = async (studentId, studentName) => {
        if (!window.confirm(`${studentName} o'quvchisining barcha jurnallarini tozalamoqchimisiz?`)) {
            return;
        }
        
        setLoading(true);
        try {
            const token = sessionStorage.getItem('token');
            const response = await axios.delete(`${API_URL}/api/attendance/clear-logs/student/${studentId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setMessage(`✅ ${response.data.message} (${response.data.deleted_count} ta yozuv)`);
            fetchLogs();
        } catch (error) {
            setMessage('❌ Jurnalni tozalashda xato: ' + (error.response?.data?.detail || error.message));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">📋 Kirish-Chiqish Jurnali</h1>
                
                {/* TOZALASH BUTTONI */}
                <button
                    onClick={() => setShowConfirm(true)}
                    className="bg-red-500 hover:bg-red-600 text-white px-5 py-2 rounded-lg transition-colors flex items-center gap-2 shadow-md"
                >
                    <span className="text-xl">🗑️</span>
                    Jurnalni tozalash
                </button>
            </div>

            {/* Xabar */}
            {message && (
                <div className={`mb-4 p-3 rounded-lg ${message.includes('✅') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {message}
                </div>
            )}

            {/* Tasdiqlash modal */}
            {showConfirm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl p-6 max-w-md w-full shadow-xl">
                        <h3 className="text-xl font-bold mb-4 text-red-600">⚠️ Jurnalni tozalash</h3>
                        <p className="text-gray-600 mb-6">
                            Bu amal <strong>barcha kirish-chiqish jurnallarini butunlay o'chiradi</strong>. 
                            Bu amalni qaytarib bo'lmaydi!
                        </p>
                        <p className="text-gray-500 text-sm mb-6">
                            Jami: <strong>{logs.length}</strong> ta yozuv o'chiriladi.
                        </p>
                        <div className="flex gap-3">
                            <button
                                onClick={clearAllLogs}
                                className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2 rounded-lg transition-colors font-semibold"
                            >
                                Ha, tozalash
                            </button>
                            <button
                                onClick={() => setShowConfirm(false)}
                                className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 py-2 rounded-lg transition-colors"
                            >
                                Bekor qilish
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Jurnal jadvali */}
            {loading ? (
                <div className="text-center py-8">⏳ Yuklanmoqda...</div>
            ) : logs.length === 0 ? (
                <div className="text-center py-8 text-gray-500">📭 Hali hech qanday ma'lumot yo'q</div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr className="bg-gray-100">
                                <th className="border p-3 text-left">ID</th>
                                <th className="border p-3 text-left">O'quvchi</th>
                                <th className="border p-3 text-left">Sinf</th>
                                <th className="border p-3 text-left">Holat</th>
                                <th className="border p-3 text-left">Ishonchlilik</th>
                                <th className="border p-3 text-left">Vaqt</th>
                                <th className="border p-3 text-left">Amallar</th>
                            </tr>
                        </thead>
                        <tbody>
                            {logs.map((log) => (
                                <tr key={log.id} className="hover:bg-gray-50">
                                    <td className="border p-3">{log.id}</td>
                                    <td className="border p-3 font-medium">{log.student_name || '-'}</td>
                                    <td className="border p-3">{log.student?.class_name || '-'}</td>
                                    <td className="border p-3">
                                        <span className={`px-2 py-1 rounded-full text-sm ${
                                            log.direction === 'entry' 
                                                ? 'bg-green-100 text-green-700' 
                                                : 'bg-blue-100 text-blue-700'
                                        }`}>
                                            {log.direction === 'entry' ? '✅ Kirish' : '🚪 Chiqish'}
                                        </span>
                                    </td>
                                    <td className="border p-3">
                                        {log.confidence_score ? `${(log.confidence_score * 100).toFixed(1)}%` : '-'}
                                    </td>
                                    <td className="border p-3">
                                        {log.timestamp ? new Date(log.timestamp).toLocaleString() : '-'}
                                    </td>
                                    <td className="border p-3">
                                        <button
                                            onClick={() => clearStudentLogs(log.student_id, log.student_name)}
                                            className="text-red-500 hover:text-red-700 text-sm"
                                        >
                                            🗑️ Tozalash
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default Attendance;
