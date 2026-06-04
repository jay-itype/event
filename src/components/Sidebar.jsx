import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import {
  LayoutDashboard, CalendarDays, Ticket,
  Users, UserCircle, LogOut, ChevronDown, Bell, Settings, Landmark, PieChart, MessageSquare, Activity, CreditCard, X, Package
} from 'lucide-react';
import './Sidebar.css';

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const { notify } = useNotification();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleLogout = () => {
    logout();
    notify.info('Signed out', 'You have been logged out successfully.');
    navigate('/auth');
  };

  const getNavItems = () => {
    const items = [
      { to: '/',          icon: <LayoutDashboard size={19} />, label: 'Dashboard' },
    ];

    const role = user?.role || 'user';

    // Events access: all except Finance Manager
    if (role !== 'finance_manager') {
      items.push({ to: '/events', icon: <CalendarDays size={19} />, label: 'Events' });
    }

    // Track Events Access: Client & User
    if (['client', 'user'].includes(role)) {
      items.push({ to: '/track-events', icon: <Activity size={19} />, label: 'Live Tracking' });
    }

    // Bookings access: Super Admin, Event Manager, Finance Manager, Client, User
    if (['super_admin', 'event_manager', 'finance_manager', 'client', 'user'].includes(role)) {
      items.push({ to: '/bookings', icon: <Ticket size={19} />, label: 'Bookings' });
    }

    // Attendees roster access: Super Admin, Event Manager, Staff Member
    if (['super_admin', 'event_manager', 'staff'].includes(role)) {
      items.push({ to: '/attendees', icon: <Users size={19} />, label: 'Attendees' });
    }

    // Venues access: Super Admin, Event Manager, Venue Manager
    if (['super_admin', 'event_manager', 'venue_manager'].includes(role)) {
      items.push({ to: '/venues', icon: <Landmark size={19} />, label: 'Venues' });
    }

    // Requests access: Everyone
    items.push({ to: '/requests', icon: <MessageSquare size={19} />, label: 'Requests' });

    // Finance access: Super Admin, Finance Manager, Event Manager
    if (['super_admin', 'finance_manager', 'event_manager'].includes(role)) {
      items.push({ to: '/finance', icon: <PieChart size={19} />, label: 'Finance' });
    }

    // Inventory access: Super Admin, Event Manager
    if (['super_admin', 'event_manager'].includes(role)) {
      items.push({ to: '/inventory', icon: <Package size={19} />, label: 'Inventory' });
    }

    // Client Billing access: Client
    if (role === 'client') {
      items.push({ to: '/billing', icon: <CreditCard size={19} />, label: 'Billing & Invoices' });
    }

    // Staff Directories: Super Admin only
    if (role === 'super_admin') {
      items.push({ to: '/staff', icon: <Users size={19} />, label: 'Staff' });
      items.push({ to: '/teams', icon: <Users size={19} />, label: 'Teams' });
    }

    // Common ones
    items.push({ to: '/profile',   icon: <UserCircle size={19} />, label: 'Profile' });
    items.push({ to: '/settings',  icon: <Settings size={19} />,   label: 'Settings' });

    return items;
  };

  const getRoleLabel = (role) => {
    switch (role) {
      case 'super_admin': return 'Super Admin';
      case 'event_manager': return 'Event Manager';
      case 'finance_manager': return 'Finance Manager';
      case 'venue_manager': return 'Venue Manager';
      case 'staff': return 'Staff Operations';
      default: return 'Client User';
    }
  };

  const handleNavClick = () => {
    if (onClose) onClose();
  };

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-icon">
          <CalendarDays size={22} color="#0b0c10" />
        </div>
        <span className="logo-text text-gradient">Evntify</span>
        <button className="sidebar-close-btn" onClick={onClose} aria-label="Close menu">
          <X size={20} />
        </button>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav scrollable" style={{ maxHeight: 'calc(100vh - 240px)', overflowY: 'auto' }}>
        <p className="nav-group-label">{getRoleLabel(user?.role)}</p>
        {getNavItems().map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={handleNavClick}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Notification hint */}
      <div className="sidebar-notif-hint glass-panel">
        <Bell size={16} color="var(--accent-color)" />
        <div>
          <strong>Notifications Active</strong>
          <p>Twilio alerts on all actions</p>
        </div>
      </div>

      {/* User Panel */}
      <div className="sidebar-user">
        <button
          id="user-menu-btn"
          className="user-btn"
          onClick={() => setShowUserMenu(p => !p)}
        >
          <div className="user-avatar">
            {user?.avatar || user?.name?.substring(0, 2).toUpperCase()}
          </div>
          <div className="user-info">
            <span className="user-name">{user?.name}</span>
            <span className="user-email">{getRoleLabel(user?.role)}</span>
          </div>
          <ChevronDown
            size={16}
            className={`chevron ${showUserMenu ? 'rotated' : ''}`}
          />
        </button>

        {showUserMenu && (
          <div className="user-menu animate-fade-in">
            <NavLink
              to="/profile"
              className="user-menu-item"
              onClick={() => { setShowUserMenu(false); handleNavClick(); }}
            >
              <UserCircle size={15} /> View Profile
            </NavLink>
            <NavLink
              to="/settings"
              className="user-menu-item"
              onClick={() => { setShowUserMenu(false); handleNavClick(); }}
            >
              <Settings size={15} /> Settings
            </NavLink>
            <button
              id="logout-btn"
              className="user-menu-item user-menu-logout"
              onClick={handleLogout}
            >
              <LogOut size={15} /> Sign Out
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
