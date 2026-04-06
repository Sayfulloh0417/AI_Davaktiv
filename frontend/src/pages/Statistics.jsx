import { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import axios from 'axios';

const API = axios.create({ baseURL: 'http://localhost:8000' });
API.interceptors.request.use(cfg => {
  const token = sessionStorage.getItem('token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];
const MEDALS = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];

export default function Statistics() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get('/api/attendance/statistics/overview')
      .then(r => { setData(r.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={styles.loadingWrap}>
      <div style={styles.spinner} />
      <p style={{ color: '#94a3b8', marginTop: 16 }}>Yuklanmoqda...</p>
    </div>
  );

  if (!data) return (
    <div style={styles.loadingWrap}>
      <p style={{ color: '#ef4444' }}>Ma'lumot yuklanmadi</p>
    </div>
  );

  const weeklyData = (data.weekly || []).map(w => ({
    ...w,
    day: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(w.date).getDay()] || w.day
  }));

  const classData = (data.class_stats || []).map(c => ({
    name: c.class_name || 'Noma\'lum',
    value: c.count
  }));

  return (
    <div style={{display:"flex", minHeight:"100vh"}}>
      <Sidebar />
      <div style={{...styles.page, flex:1}}>
      {/* Header */}
      <div style={styles.header}>
        <button onClick={() => navigate(-1)} style={styles.backBtn}>
          ← Orqaga
        </button>
        <div>
          <h1 style={styles.title}>📊 Statistika</h1>
          <p style={styles.subtitle}>Bu oylik umumiy ko'rsatkichlar</p>
        </div>
      </div>

      {/* Stat Cards */}
      <div style={styles.cardGrid}>
        <div style={{ ...styles.card, borderTop: '4px solid #3b82f6' }}>
          <div style={styles.cardIcon}>👥</div>
          <div>
            <p style={styles.cardLabel}>Jami o'quvchilar</p>
            <h2 style={styles.cardValue}>{data.total_students}</h2>
          </div>
        </div>
        <div style={{ ...styles.card, borderTop: '4px solid #10b981' }}>
          <div style={styles.cardIcon}>📋</div>
          <div>
            <p style={styles.cardLabel}>Bu oy kelganlar</p>
            <h2 style={styles.cardValue}>{data.month_entries}</h2>
          </div>
        </div>
        <div style={{ ...styles.card, borderTop: '4px solid #f59e0b' }}>
          <div style={styles.cardIcon}>🕐</div>
          <div>
            <p style={styles.cardLabel}>O'rtacha kelish vaqti</p>
            <h2 style={styles.cardValue}>{data.avg_checkin_time}</h2>
          </div>
        </div>
        <div style={{ ...styles.card, borderTop: '4px solid #ef4444' }}>
          <div style={styles.cardIcon}>⚠️</div>
          <div>
            <p style={styles.cardLabel}>Kechikish foizi</p>
            <h2 style={{ ...styles.cardValue, color: '#ef4444' }}>{data.late_rate}%</h2>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div style={styles.chartsRow}>
        {/* Weekly Bar Chart */}
        <div style={styles.chartCard}>
          <h3 style={styles.chartTitle}>📅 Haftalik davomat</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={weeklyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="day" tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <Tooltip
                contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#fff' }}
                cursor={{ fill: 'rgba(59,130,246,0.1)' }}
              />
              <Bar dataKey="count" fill="#3b82f6" radius={[6, 6, 0, 0]} name="Kelganlar" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top 5 Students */}
        <div style={styles.chartCard}>
          <h3 style={styles.chartTitle}>🏆 Top 5 o'quvchilar</h3>
          {data.top_students && data.top_students.length > 0 ? (
            <ul style={styles.topList}>
              {data.top_students.map((s, i) => (
                <li key={i} style={styles.topItem}>
                  <span style={styles.medal}>{MEDALS[i]}</span>
                  <span style={styles.topName}>{s.name}</span>
                  <span style={styles.topCount}>{s.count} marta</span>
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ color: '#64748b', textAlign: 'center', marginTop: 40 }}>
              Hozircha ma'lumot yo'q
            </p>
          )}
        </div>
      </div>

      {/* Class Donut Chart */}
      <div style={{ ...styles.chartCard, marginTop: 20 }}>
        <h3 style={styles.chartTitle}>🏫 Sinflar bo'yicha davomat</h3>
        {classData.length > 0 ? (
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={classData}
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={110}
                paddingAngle={4}
                dataKey="value"
              >
                {classData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#fff' }}
              />
              <Legend
                formatter={(value) => <span style={{ color: '#94a3b8' }}>{value}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <p style={{ color: '#64748b', textAlign: 'center', marginTop: 40 }}>
            Hozircha ma'lumot yo'q
          </p>
        )}
      </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#0f172a',
    color: '#f1f5f9',
    padding: '24px',
    fontFamily: "'Segoe UI', sans-serif",
  },
  loadingWrap: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#0f172a',
  },
  spinner: {
    width: 40, height: 40,
    border: '4px solid #1e293b',
    borderTop: '4px solid #3b82f6',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 20,
    marginBottom: 28,
  },
  backBtn: {
    background: '#1e293b',
    color: '#94a3b8',
    border: '1px solid #334155',
    borderRadius: 8,
    padding: '8px 16px',
    cursor: 'pointer',
    fontSize: 14,
  },
  title: {
    margin: 0,
    fontSize: 26,
    fontWeight: 700,
    color: '#f1f5f9',
  },
  subtitle: {
    margin: '4px 0 0',
    color: '#64748b',
    fontSize: 14,
  },
  cardGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: 16,
    marginBottom: 24,
  },
  card: {
    background: '#1e293b',
    borderRadius: 12,
    padding: '20px 24px',
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
  },
  cardIcon: {
    fontSize: 32,
  },
  cardLabel: {
    margin: 0,
    color: '#64748b',
    fontSize: 13,
  },
  cardValue: {
    margin: '4px 0 0',
    fontSize: 28,
    fontWeight: 700,
    color: '#f1f5f9',
  },
  chartsRow: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 20,
  },
  chartCard: {
    background: '#1e293b',
    borderRadius: 12,
    padding: '20px 24px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
  },
  chartTitle: {
    margin: '0 0 16px',
    fontSize: 16,
    fontWeight: 600,
    color: '#f1f5f9',
  },
  topList: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
  },
  topItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '10px 0',
    borderBottom: '1px solid #0f172a',
  },
  medal: {
    fontSize: 20,
  },
  topName: {
    flex: 1,
    color: '#e2e8f0',
    fontSize: 14,
  },
  topCount: {
    color: '#3b82f6',
    fontWeight: 600,
    fontSize: 13,
  },
};
