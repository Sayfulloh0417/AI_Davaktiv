import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n';

const LANGS = [
  { code: 'uz', label: "O'zbekcha", flag: '🇺🇿' },
  { code: 'ru', label: 'Русский',   flag: '🇷🇺' },
  { code: 'en', label: 'English',   flag: '🇬🇧' },
];

function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const [langOpen, setLangOpen] = useState(false);
  const dropRef = useRef(null);

  const user = JSON.parse(sessionStorage.getItem('user') || '{}');
  const currentLang = LANGS.find(l => l.code === i18n.language) || LANGS[0];

  const menuItems = [
    { icon: '📊', label: t('dashboard'), path: '/dashboard' },
    { icon: '👨‍🎓', label: t('students'), path: '/students' },
    { icon: '🏫', label: t('schools'), path: '/schools' },
    { icon: '📈', label: 'Statistika', path: '/statistics' },
  ];

  const handleLogout = () => {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    navigate('/login');
  };

  // Tashqariga bosilsa yopiladi
  useEffect(() => {
    function handleClick(e) {
      if (dropRef.current && !dropRef.current.contains(e.target)) {
        setLangOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div className="w-64 bg-gray-900 min-h-screen flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-gray-700">
        <div className="flex items-center gap-3">
          <span className="text-3xl">🏫</span>
          <div>
            <h1 className="text-white font-bold text-lg">SchoolGuard</h1>
            <p className="text-gray-400 text-xs">Nazorat tizimi</p>
          </div>
        </div>
      </div>

      {/* Menyu */}
      <nav className="flex-1 p-4">
        {menuItems.map((item) => (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-1 text-left transition-colors ${
              location.pathname === item.path
                ? 'bg-blue-600 text-white'
                : 'text-gray-400 hover:bg-gray-800 hover:text-white'
            }`}
          >
            <span className="text-xl">{item.icon}</span>
            <span className="font-medium">{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Pastki qism */}
      <div className="p-4 border-t border-gray-700">
        {/* Foydalanuvchi */}
        <div className="flex items-center gap-3 mb-3 px-2">
          <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
            {user.full_name?.[0] || 'A'}
          </div>
          <div>
            <p className="text-white text-sm font-medium">{user.full_name || 'Admin'}</p>
            <p className="text-gray-400 text-xs">{user.role || 'super_admin'}</p>
          </div>
        </div>



        {/* Til tanlash */}
        <div className="relative mb-2" ref={dropRef}>
          <button
            onClick={() => setLangOpen(!langOpen)}
            className="w-full flex items-center gap-2 px-4 py-2 rounded-lg text-gray-400 hover:bg-gray-800 hover:text-white transition-colors"
          >
            <span>{currentLang.flag}</span>
            <span className="text-sm flex-1 text-left">{currentLang.label}</span>
            <span className="text-xs">▾</span>
          </button>
          {langOpen && (
            <div className="absolute bottom-full left-0 right-0 mb-1 bg-gray-800 border border-gray-700 rounded-xl shadow-lg z-50 py-1">
              {LANGS.map(lang => (
                <button
                  key={lang.code}
                  onClick={() => { i18n.changeLanguage(lang.code); setLangOpen(false); }}
                  className={`w-full flex items-center gap-2 px-4 py-2 text-sm transition-colors hover:bg-gray-700 ${lang.code === i18n.language ? 'text-blue-400 font-medium' : 'text-gray-400'}`}
                >
                  <span>{lang.flag}</span>
                  <span>{lang.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        {/* Chiqish */}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-2 rounded-lg text-gray-400 hover:bg-red-900 hover:text-red-300 transition-colors"
        >
          <span>🚪</span>
          <span className="text-sm">{t('logout')}</span>
        </button>
      </div>
    </div>
  );
}

export default Sidebar;
