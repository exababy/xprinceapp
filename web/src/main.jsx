import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import '@fontsource-variable/onest';
import './styles.css';
import { AuthProvider, useAuth } from './auth.jsx';
import { DialogHost } from './ui.jsx';
import Layout from './Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Devices from './pages/Devices.jsx';
import DeviceDetail from './pages/DeviceDetail.jsx';
import Playlists from './pages/Playlists.jsx';
import Schedules from './pages/Schedules.jsx';
import ScheduleEditor from './pages/ScheduleEditor.jsx';
import Media from './pages/Media.jsx';
import Tutorials from './pages/Tutorials.jsx';
import Builder from './builder/Builder.jsx';

document.documentElement.dataset.theme = localStorage.getItem('xp.theme') || 'light';

function Guard({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? children : <Navigate to="/login" replace />;
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Login register />} />
        <Route path="/dashboard/playlists/:id/builder" element={<Guard><Builder /></Guard>} />
        <Route path="/dashboard/schedules/:id/builder" element={<Guard><ScheduleEditor /></Guard>} />
        <Route path="/dashboard" element={<Guard><Layout /></Guard>}>
          <Route index element={<Dashboard />} />
          <Route path="devices" element={<Devices />} />
          <Route path="devices/:id" element={<DeviceDetail />} />
          <Route path="schedules" element={<Schedules />} />
          <Route path="playlists" element={<Playlists />} />
          <Route path="media" element={<Media />} />
          <Route path="tutorials" element={<Tutorials />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
      <DialogHost />
    </AuthProvider>
  </BrowserRouter>
);
