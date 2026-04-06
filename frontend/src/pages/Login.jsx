// Login.jsx — Tizimga kirish sahifasi
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';

function Login() {
  // useState — bu komponentning "xotirasi"
  // email o'zgarsa, React avtomatik sahifani yangilaydi
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');      // Xato xabari
  const [loading, setLoading] = useState(false); // Yuklanyaptimi?

  // useNavigate — sahifalar orasida o'tish uchun
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault(); // Brauzerning sahifani qayta yuklashini to'xtatamiz
    setError('');
    setLoading(true);

    try {
      // API ga login so'rovini yuboramiz
      const response = await authAPI.login(email, password);
      const { access_token, role, full_name } = response.data;

      // Tokenni localStorage ga saqlaymiz — sahifa yopilsa ham saqlanib qoladi
      sessionStorage.setItem('token', access_token);
      sessionStorage.setItem('user', JSON.stringify({ role, full_name }));

      // Dashboardga o'tamiz
      navigate('/dashboard');
    } catch (err) {
      // Xato bo'lsa foydalanuvchiga ko'rsatamiz
      setError(err.response?.data?.detail || 'Xato yuz berdi. Qayta urinib ko\'ring.');
    } finally {
      setLoading(false);
    }
  };

  return (
    // min-h-screen — sahifa balandligi kamida ekran balandligi
    // flex items-center justify-center — markazga joylashtirish
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md">

        {/* Logo va sarlavha */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🏫</div>
          <h1 className="text-2xl font-bold text-gray-800">SchoolGuard</h1>
          <p className="text-gray-500 mt-1">Maktab kirish-chiqish nazorat tizimi</p>
        </div>

        {/* Xato xabari — faqat xato bo'lganda ko'rinadi */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg mb-4 text-sm">
            ⚠️ {error}
          </div>
        )}

        {/* Login forma */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@schoolguard.uz"
              required
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Parol
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-medium py-2.5 rounded-lg transition-colors"
          >
            {/* loading bo'lsa "Kirilmoqda...", aks holda "Kirish" */}
            {loading ? '⏳ Kirilmoqda...' : 'Kirish'}
          </button>
        </form>

        <p className="text-center text-xs text-gray-400 mt-6">
          SchoolGuard v1.0 © 2024
        </p>
      </div>
    </div>
  );
}

export default Login;