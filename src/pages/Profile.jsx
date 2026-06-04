import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useEventContext } from '../context/EventContext';
import { useNotification } from '../context/NotificationContext';
import { User, Mail, Phone, CalendarDays, CheckCircle, Ticket, Clock, MapPin } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import './Profile.css';

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const { bookings, events } = useEventContext();
  const { notify } = useNotification();

  const [formData, setFormData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
  });

  const [isEditing, setIsEditing] = useState(false);

  // Stats
  const personalBookings = bookings.filter(b => b.userId === user?.id);
  const totalEventsAttended = personalBookings.length;

  const handleUpdate = (e) => {
    e.preventDefault();
    updateProfile(formData);
    notify.success('Profile Updated', 'Your profile details have been saved.');
    setIsEditing(false);
  };

  return (
    <div className="animate-fade-in">
      <div className="section-header" style={{ marginBottom: '32px' }}>
        <div>
          <h1>My Profile</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>Manage your account settings, personal stats, and contact details.</p>
        </div>
      </div>

      <div className="profile-grid">
        {/* Left Card: Summary Card */}
        <div className="profile-summary-column">
          <div className="glass-panel summary-card">
            <div className="profile-avatar-big">
              {user?.avatar || user?.name?.substring(0, 2).toUpperCase()}
            </div>
            <h2>{user?.name}</h2>
            <p className="summary-email">{user?.email}</p>

            <div className="profile-quick-stats">
              <div className="p-stat">
                <Ticket size={18} color="var(--accent-color)" />
                <div>
                  <strong>{totalEventsAttended}</strong>
                  <span>Booked Tickets</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Card: Details Form */}
        <div className="profile-details-column">
          <div className="glass-panel details-card">
            <div className="details-card-header">
              <h3>Profile Details</h3>
              {!isEditing ? (
                <button className="btn btn-outline btn-sm" onClick={() => setIsEditing(true)}>Edit Details</button>
              ) : (
                <span className="editing-status">Editing Account</span>
              )}
            </div>

            <form onSubmit={handleUpdate} className="profile-form">
              <div className="input-group">
                <label><User size={14} /> Full Name</label>
                <input
                  id="profile-name"
                  type="text"
                  className="input-field"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  disabled={!isEditing}
                  required
                />
              </div>

              <div className="input-group">
                <label><Mail size={14} /> Email Address</label>
                <input
                  id="profile-email"
                  type="email"
                  className="input-field"
                  value={user?.email || ''}
                  disabled
                />
                <span className="input-hint">Email address cannot be changed (primary login identifier).</span>
              </div>

              <div className="input-group">
                <label><Phone size={14} /> Contact Phone Number</label>
                <input
                  id="profile-phone"
                  type="tel"
                  className="input-field"
                  placeholder="Not provided"
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  disabled={!isEditing}
                />
              </div>

              {isEditing && (
                <div className="form-actions" style={{ marginTop: '20px', borderTop: 'none', paddingTop: 0 }}>
                  <button type="button" className="btn btn-outline" onClick={() => { setIsEditing(false); setFormData({ name: user?.name, phone: user?.phone }); }}>Cancel</button>
                  <button type="submit" className="btn btn-primary"><CheckCircle size={15} /> Save Changes</button>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
