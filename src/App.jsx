import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { EventProvider } from './context/EventContext';
import { NotificationProvider } from './context/NotificationContext';
import ToastContainer from './components/Toast';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Events from './pages/Events';
import Bookings from './pages/Bookings';
import Attendees from './pages/Attendees';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import AuthPage from './pages/Auth';
import Finance from './pages/Finance';
import Venues from './pages/Venues';
import Staff from './pages/Staff';
import Teams from './pages/Teams';
import Requests from './pages/Requests';
import TrackEvents from './pages/TrackEvents';
import ClientBilling from './pages/ClientBilling';
import Inventory from './pages/Inventory';

import { Menu, CalendarDays } from 'lucide-react';

// ── Auth Guard Protected Layout ──────────────────────────────────────────────
function ProtectedLayout() {
  const { user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  if (!user) return <Navigate to="/auth" replace />;

  return (
    <div className={`app-container ${sidebarOpen ? 'sidebar-open' : ''}`}>
      {/* Mobile Top Bar */}
      <header className="mobile-header">
        <button className="menu-toggle-btn" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
          <Menu size={24} />
        </button>
        <div className="mobile-brand">
          <CalendarDays size={20} color="var(--accent-color)" />
          <span className="text-gradient">Evntify</span>
        </div>
        <div style={{ width: 24 }}></div> {/* spacer */}
      </header>

      {/* Backdrop overlay */}
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)}></div>}

      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="main-content">
        <Routes>
          <Route path="/"           element={<Dashboard />} />
          <Route path="/events"     element={<Events />} />
          <Route path="/bookings"   element={<Bookings />} />
          <Route path="/attendees"  element={<Attendees />} />
          <Route path="/finance"    element={<Finance />} />
          <Route path="/venues"     element={<Venues />} />
          <Route path="/staff"      element={<Staff />} />
          <Route path="/teams"      element={<Teams />} />
          <Route path="/requests"   element={<Requests />} />
          <Route path="/track-events" element={<TrackEvents />} />
          <Route path="/billing"    element={<ClientBilling />} />
          <Route path="/inventory"  element={<Inventory />} />
          <Route path="/profile"    element={<Profile />} />
          <Route path="/settings"   element={<Settings />} />
          <Route path="*"           element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function AuthRoute() {
  const { user } = useAuth();
  if (user) return <Navigate to="/" replace />;
  return <AuthPage />;
}

// ── Root App Routing ─────────────────────────────────────────────────────────
export default function App() {
  return (
    <NotificationProvider>
      <AuthProvider>
        <EventProvider>
          <HashRouter>
            <ToastContainer />
            <Routes>
              <Route path="/auth" element={<AuthRoute />} />
              <Route path="/*"    element={<ProtectedLayout />} />
            </Routes>
          </HashRouter>
        </EventProvider>
      </AuthProvider>
    </NotificationProvider>
  );
}
