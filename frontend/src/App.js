// import React from 'react';
// import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
// import Login from './pages/Login';
// import Dashboard from './pages/Dashboard';
// import Students from './pages/Students';
// import Schools from './pages/Schools';
// import StudentDetail from './pages/StudentDetail';
// import Attendance from './pages/Attendance';
// import Statistics from './pages/Statistics';
// import SchoolDetail from './pages/SchoolDetail';

// // Himoyalangan route — token bo'lmasa login sahifasiga yuboradi
// const ProtectedRoute = ({ children }) => {
//   const token = sessionStorage.getItem('token');
//   return token ? children : <Navigate to="/login" replace />;
// };

// function App() {
//   return (
//     <BrowserRouter>
//       <Routes>
//         {/* Ochiq sahifalar */}
//         <Route path="/login" element={<Login />} />

//         {/* Himoyalangan sahifalar */}
//         <Route path="/dashboard" element={
//           <ProtectedRoute><Dashboard /></ProtectedRoute>
//         } />
//         <Route path="/students" element={
//           <ProtectedRoute><Students /></ProtectedRoute>
//         } />
//         <Route path="/students/:id" element={
//           <ProtectedRoute><StudentDetail /></ProtectedRoute>
//         } />
//         <Route path="/schools" element={
//           <ProtectedRoute><Schools /></ProtectedRoute>
//         } />
//         <Route path="/schools/:id" element={
//           <ProtectedRoute><SchoolDetail /></ProtectedRoute>
//         } />
//         <Route path="/statistics" element={
//           <ProtectedRoute><Statistics /></ProtectedRoute>
//         } />
//         <Route path="/attendance" element={
//           <ProtectedRoute><Attendance /></ProtectedRoute>
//         } />

//         <Route path="/" element={<Navigate to="/dashboard" replace />} />
//       </Routes>
//     </BrowserRouter>
//   );
// }

// export default App;





import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import Schools from './pages/Schools';
import StudentDetail from './pages/StudentDetail';
import Attendance from './pages/Attendance';
import Statistics from './pages/Statistics';
import SchoolDetail from './pages/SchoolDetail';

const ProtectedRoute = ({ children }) => {
  const token = sessionStorage.getItem('token');
  return token ? children : <Navigate to="/login" replace />;
};

const Layout = ({ children }) => (
  <div className="flex min-h-screen bg-slate-900">
    <Sidebar />
    <div className="flex-1 overflow-auto">
      {children}
    </div>
  </div>
);

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/dashboard" element={
          <ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>
        } />
        <Route path="/students" element={
          <ProtectedRoute><Layout><Students /></Layout></ProtectedRoute>
        } />
        <Route path="/students/:id" element={
          <ProtectedRoute><Layout><StudentDetail /></Layout></ProtectedRoute>
        } />
        <Route path="/schools" element={
          <ProtectedRoute><Layout><Schools /></Layout></ProtectedRoute>
        } />
        <Route path="/schools/:id" element={
          <ProtectedRoute><Layout><SchoolDetail /></Layout></ProtectedRoute>
        } />
        <Route path="/statistics" element={
          <ProtectedRoute><Layout><Statistics /></Layout></ProtectedRoute>
        } />
        <Route path="/attendance" element={
          <ProtectedRoute><Layout><Attendance /></Layout></ProtectedRoute>
        } />

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;


