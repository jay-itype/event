import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useEventContext } from '../context/EventContext';
import { Users, Plus, Shield, User, Trash2, Mail, Briefcase, X, UserCheck } from 'lucide-react';
import { useNotification } from '../context/NotificationContext';
import './Staff.css';

export default function Staff() {
  const { user, users, addStaffMember, removeStaffMember, approveClient } = useAuth();
  const { bookings } = useEventContext();
  const { notify } = useNotification();

  const [showAddModal, setShowAddModal] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'staff',
    salary: '3500',
    phone: '',
    joinedDate: new Date().toISOString().split('T')[0]
  });

  const handleAddSubmit = (e) => {
    e.preventDefault();

    const res = addStaffMember({
      name: formData.name,
      email: formData.email,
      password: formData.password,
      role: formData.role,
      salary: parseFloat(formData.salary) || 0,
      phone: formData.phone,
      joinedDate: formData.joinedDate
    });

    if (res.success) {
      notify.success('Account Onboarded 🚀', `Successfully onboarded ${formData.name} as a ${formData.role}!`);
      setShowAddModal(false);
      setFormData({
        name: '',
        email: '',
        password: '',
        role: 'staff',
        salary: '3500',
        phone: '',
        joinedDate: new Date().toISOString().split('T')[0]
      });
    } else {
      notify.error('Onboarding Failed', res.message);
    }
  };

  const handleRemoveClick = (id, name) => {
    if (id === user.id) {
      notify.warning('Self Lockout Guard', 'For security reasons, you cannot delete your own Super Admin account.');
      return;
    }

    if (window.confirm(`Are you sure you want to remove ${name} from your team?`)) {
      removeStaffMember(id);
      notify.success('Account Removed', `Successfully offboarded ${name} from directories.`);
    }
  };

  const getRoleLabel = (role) => {
    switch (role) {
      case 'super_admin': return 'Super Admin';
      case 'event_manager': return 'Event Manager';
      case 'finance_manager': return 'Finance Manager';
      case 'venue_manager': return 'Venue Manager';
      case 'staff': return 'Staff Operations';
      case 'client': return 'Client / User';
      default: return role;
    }
  };

  const getRoleBadgeClass = (role) => {
    switch (role) {
      case 'super_admin': return 'badge-super';
      case 'event_manager': return 'badge-manager';
      case 'finance_manager': return 'badge-finance';
      case 'venue_manager': return 'badge-venue';
      case 'staff': return 'badge-staff';
      default: return 'badge-client';
    }
  };

  const isSuperAdmin = user?.role === 'super_admin';

  if (!isSuperAdmin) {
    return (
      <div className="glass-panel error-panel animate-fade-in" style={{ padding: '40px', textAlign: 'center', marginTop: '40px' }}>
        <Users size={48} color="var(--danger)" style={{ marginBottom: '16px' }} />
        <h2>Access Denied</h2>
        <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>
          This administrative control console is strictly restricted to **Super Admins**. Please log in with the main admin credentials.
        </p>
      </div>
    );
  }

  // Filter clients, standard unapproved users vs actual management staff
  const staffMembers = users.filter(u => !['client', 'user'].includes(u.role));
  const clientUsers = users.filter(u => u.role === 'client');
  const pendingUsers = users.filter(u => u.role === 'user');

  return (
    <div className="staff-container animate-fade-in">
      <div className="staff-header-row">
        <div>
          <h1>Staff & Client Directories</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>Onboard staff, assign roles, verify client users, and manage administrative databases.</p>
        </div>
        <div>
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            <Plus size={16} /> Onboard Account
          </button>
        </div>
      </div>

      <div className="staff-panels-grid">
        {/* Team Roster List */}
        <div className="glass-panel roster-card">
          <h3>Management Team ({staffMembers.length})</h3>
          <div className="roster-table-wrap">
            <table className="roster-table">
              <thead>
                <tr>
                  <th>Team Member</th>
                  <th>Role & Joining</th>
                  <th>Monthly Salary</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {staffMembers.map(item => (
                  <tr key={item.id}>
                    <td>
                      <div className="member-info-col">
                        <div className="member-avatar">{item.avatar}</div>
                        <div>
                          <strong>{item.name}</strong>
                          <span className="member-phone" style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)' }}>
                            {item.phone || 'No phone recorded'} • {item.email}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`role-badge ${getRoleBadgeClass(item.role)}`} style={{ display: 'inline-block' }}>
                        {getRoleLabel(item.role)}
                      </span>
                      <span style={{ display: 'block', fontSize: '10px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                        Joined: {item.joinedDate || 'N/A'}
                      </span>
                    </td>
                    <td>
                      <strong style={{ color: 'var(--accent-color)', fontSize: '14px' }}>
                        ${(item.salary || 3000).toLocaleString()}/mo
                      </strong>
                    </td>
                    <td>
                      <button
                        className="delete-team-btn"
                        onClick={() => handleRemoveClick(item.id, item.name)}
                        title="Remove Team Member"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Client Users Database */}
        <div className="glass-panel client-database-card">
          <h3>Registered Clients Database ({clientUsers.length})</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '4px', marginBottom: '16px' }}>
            List of users registered for event bookings and ticket collections.
          </p>

          <div className="client-scroll-wrap scrollable" style={{ maxHeight: '280px', overflowY: 'auto' }}>
            {clientUsers.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '12px', textAlign: 'center', padding: '20px' }}>
                No approved clients yet.
              </p>
            ) : (
              clientUsers.map(client => {
                const clientBookings = bookings.filter(b => b.userId === client.id);
                return (
                  <div key={client.id} className="client-db-item">
                    <div className="client-db-avatar">
                      {client.avatar}
                    </div>
                    <div style={{ flex: 1 }}>
                      <strong style={{ color: '#fff' }}>{client.name}</strong>
                      <span className="client-db-meta">
                        {client.email} • {clientBookings.length} bookings
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <h3 style={{ marginTop: '24px', borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
            Pending Client Approvals ({pendingUsers.length})
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '4px', marginBottom: '16px' }}>
            Signed-up users waiting for official Client verification.
          </p>

          <div className="client-scroll-wrap scrollable" style={{ maxHeight: '200px', overflowY: 'auto' }}>
            {pendingUsers.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '12px', textAlign: 'center', padding: '20px' }}>
                No pending registrations.
              </p>
            ) : (
              pendingUsers.map(pUser => (
                <div key={pUser.id} className="client-db-item" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div className="client-db-avatar">{pUser.avatar}</div>
                    <div>
                      <strong style={{ color: '#fff' }}>{pUser.name}</strong>
                      <span className="client-db-meta" style={{ display: 'block', fontSize: '11px' }}>{pUser.email}</span>
                    </div>
                  </div>
                  <button
                    className="btn btn-primary"
                    style={{ padding: '6px 12px', fontSize: '11px', borderRadius: '8px' }}
                    onClick={() => {
                      approveClient(pUser.id);
                      notify.success('Client Approved', `${pUser.name} has been approved as an official Client!`);
                    }}
                  >
                    <UserCheck size={12} /> Approve
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Onboard Staff Modal */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content animate-fade-in" style={{ maxWidth: '420px' }}>
            <div className="modal-header">
              <h2>Onboard Profile</h2>
              <button className="close-btn" onClick={() => setShowAddModal(false)}>
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="onboard-form">
              <div className="input-group">
                <label>Full Name</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. John Doe"
                  value={formData.name}
                  onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>

              <div className="input-group">
                <label>Email Address</label>
                <input
                  type="email"
                  className="input-field"
                  placeholder="e.g. staff@evntify.com"
                  value={formData.email}
                  onChange={e => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  required
                />
              </div>

              <div className="input-group">
                <label>Security Password</label>
                <input
                  type="password"
                  className="input-field"
                  placeholder="Minimum 6 characters"
                  value={formData.password}
                  onChange={e => setFormData(prev => ({ ...prev, password: e.target.value }))}
                  required
                />
              </div>

              <div className="input-group">
                <label>Security Role Access</label>
                <select
                  className="input-field select-field"
                  value={formData.role}
                  onChange={e => setFormData(prev => ({ ...prev, role: e.target.value }))}
                >
                  <option value="event_manager">Event Manager</option>
                  <option value="finance_manager">Finance Manager</option>
                  <option value="venue_manager">Venue Manager</option>
                  <option value="staff">Staff Operations</option>
                  <option value="client">Client User</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>

              <div className="input-group">
                <label>Phone Number</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. +1 555 1234"
                  value={formData.phone}
                  onChange={e => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>

              <div className="input-group">
                <label>Joining Date</label>
                <input
                  type="date"
                  className="input-field"
                  value={formData.joinedDate}
                  onChange={e => setFormData(prev => ({ ...prev, joinedDate: e.target.value }))}
                />
              </div>

              <div className="input-group">
                <label>Monthly Salary (USD)</label>
                <input
                  type="number"
                  className="input-field"
                  placeholder="e.g. 3500"
                  value={formData.salary}
                  onChange={e => setFormData(prev => ({ ...prev, salary: e.target.value }))}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }}>
                <UserCheck size={16} /> Complete Onboarding
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
