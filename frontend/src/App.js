import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import Schools from './pages/Schools';
import StudentDetail from './pages/StudentDetail';
import Attendance from './pages/Attendance';
import Statistics from './pages/Statistics';
import SchoolDetail from './pages/SchoolDetail';

// Himoyalangan route — token bo'lmasa login sahifasiga yuboradi
const ProtectedRoute = ({ children }) => {
  const token = sessionStorage.getItem('token');
  return token ? children : <Navigate to="/login" replace />;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Ochiq sahifalar */}
        <Route path="/login" element={<Login />} />

        {/* Himoyalangan sahifalar */}
        <Route path="/dashboard" element={
          <ProtectedRoute><Dashboard /></ProtectedRoute>
        } />
        <Route path="/students" element={
          <ProtectedRoute><Students /></ProtectedRoute>
        } />
        <Route path="/students/:id" element={
          <ProtectedRoute><StudentDetail /></ProtectedRoute>
        } />
        <Route path="/schools" element={
          <ProtectedRoute><Schools /></ProtectedRoute>
        } />
        <Route path="/schools/:id" element={
          <ProtectedRoute><SchoolDetail /></ProtectedRoute>
        } />
        <Route path="/statistics" element={
          <ProtectedRoute><Statistics /></ProtectedRoute>
        } />
        <Route path="/attendance" element={
          <ProtectedRoute><Attendance /></ProtectedRoute>
        } />

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
