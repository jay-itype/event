import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useEventContext } from '../context/EventContext';
import { useNotification } from '../context/NotificationContext';
import { Users, Plus, Shield, Trash2, Edit, X, Calendar, MapPin, Briefcase, PlusCircle, UserCheck } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import './Teams.css';

export default function Teams() {
  const { user, users } = useAuth();
  const { teams = [], addTeam, deleteTeam, updateTeam, events = [], updateEvent } = useEventContext();
  const { notify } = useNotification();

  // Modals visibility
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showPeopleModal, setShowPeopleModal] = useState(false);

  // Focus targets
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [peopleFormState, setPeopleFormState] = useState([]); // Array of user IDs

  // Form states
  const [teamForm, setTeamForm] = useState({
    name: '',
    managerId: ''
  });

  const [editTeamForm, setEditTeamForm] = useState({
    name: '',
    managerId: ''
  });

  const managers = users.filter(u => ['event_manager', 'finance_manager', 'venue_manager', 'staff'].includes(u.role));
  const eligibleStaff = users.filter(u => !['super_admin', 'client'].includes(u.role));

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!teamForm.name || !teamForm.managerId) {
      notify.warning('Input Required', 'Please enter a team name and select a manager.');
      return;
    }

    const res = addTeam({
      name: teamForm.name,
      managerId: teamForm.managerId,
      memberIds: []
    });

    if (res.success) {
      notify.success('Team Created 👥', `"${teamForm.name}" has been registered successfully.`);
      setShowAddModal(false);
      setTeamForm({ name: '', managerId: '' });
    } else {
      notify.error('Creation Failed', res.message);
    }
  };

  const handleEditClick = (team) => {
    setSelectedTeam(team);
    setEditTeamForm({
      name: team.name,
      managerId: team.managerId
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!editTeamForm.name || !editTeamForm.managerId || !selectedTeam) return;

    const res = updateTeam(selectedTeam.id, {
      name: editTeamForm.name,
      managerId: editTeamForm.managerId
    });

    if (res.success) {
      notify.success('Team Details Saved', `Successfully updated corporate team "${editTeamForm.name}"!`);
      setShowEditModal(false);
      setSelectedTeam(null);
    } else {
      notify.error('Update Failed', 'Could not apply team changes.');
    }
  };

  const handleDeleteClick = (teamId, name) => {
    if (window.confirm(`Are you sure you want to disband the team "${name}"? Managed events will be unassigned.`)) {
      deleteTeam(teamId);
      notify.success('Team Disbanded 🚫', `"${name}" has been removed from operations.`);
    }
  };

  const handleAssignClick = (team) => {
    setSelectedTeam(team);
    const unmanagedEvents = events.filter(e => e.teamId !== team.id);
    setSelectedEventId(unmanagedEvents[0]?.id || '');
    setShowAssignModal(true);
  };

  const handleAssignSubmit = (e) => {
    e.preventDefault();
    if (!selectedEventId || !selectedTeam) return;

    const res = updateEvent(selectedEventId, { teamId: selectedTeam.id });

    if (res.success) {
      const selectedEvent = events.find(ev => ev.id === selectedEventId);
      notify.success('Event Assigned 🗓️', `"${selectedEvent?.title}" is now managed by "${selectedTeam.name}".`);
      setShowAssignModal(false);
      setSelectedEventId('');
      setSelectedTeam(null);
    } else {
      notify.error('Assignment Failed', 'Could not update event management details.');
    }
  };

  const handlePeopleClick = (team) => {
    setSelectedTeam(team);
    setPeopleFormState(team.memberIds || []);
    setShowPeopleModal(true);
  };

  const handlePeopleSubmit = (e) => {
    e.preventDefault();
    if (!selectedTeam) return;

    const res = updateTeam(selectedTeam.id, {
      memberIds: peopleFormState
    });

    if (res.success) {
      notify.success('Roster Synchronized 👥', `Roster for "${selectedTeam.name}" has been updated.`);
      setShowPeopleModal(false);
      setSelectedTeam(null);
    } else {
      notify.error('Sync Failed', 'Could not save roster changes.');
    }
  };

  const togglePeopleFormState = (userId) => {
    setPeopleFormState(prev => 
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  const getRoleLabel = (role) => {
    switch (role) {
      case 'super_admin': return 'Super Admin';
      case 'event_manager': return 'Event Manager';
      case 'finance_manager': return 'Finance Manager';
      case 'venue_manager': return 'Venue Manager';
      case 'staff': return 'Staff Operations';
      default: return role;
    }
  };

  const isSuperAdmin = user?.role === 'super_admin';

  if (!isSuperAdmin) {
    return (
      <div className="glass-panel error-panel animate-fade-in" style={{ padding: '40px', textAlign: 'center', marginTop: '40px' }}>
        <Users size={48} color="var(--danger)" style={{ marginBottom: '16px', marginInline: 'auto' }} />
        <h2>Access Denied</h2>
        <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>
          This control center is strictly restricted to **Super Admins**. Please log in with the main administrative profile.
        </p>
      </div>
    );
  }

  return (
    <div className="teams-container animate-fade-in">
      {/* Header */}
      <div className="teams-header-row">
        <div>
          <h1>Corporate Teams & Staging</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>
            Configure operational departments, delegate team leadership, and track team-specific event calendars.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => {
          setTeamForm({
            name: '',
            managerId: managers[0]?.id || ''
          });
          setShowAddModal(true);
        }}>
          <Plus size={16} /> Create Corporate Team
        </button>
      </div>

      {teams.length === 0 ? (
        <div className="glass-panel empty-teams-panel">
          <Users size={48} style={{ color: 'var(--accent-color)', opacity: 0.7 }} />
          <h3>No Teams Configured</h3>
          <p>Dispatched event planners must be grouped into operational teams. Disbanded or vacant rosters will be listed here once created.</p>
          <button className="btn btn-primary" style={{ marginTop: '12px' }} onClick={() => setShowAddModal(true)}>
            <Plus size={16} /> Get Started Now
          </button>
        </div>
      ) : (
        <div className="teams-grid">
          {teams.map(team => {
            const teamLeader = users.find(u => u.id === team.managerId);
            const teamEvents = events.filter(e => e.teamId === team.id);
            const teamMembers = users.filter(u => (team.memberIds || []).includes(u.id));

            return (
              <div key={team.id} className="glass-panel team-card animate-fade-in">
                <div className="team-card-header">
                  <div className="team-name-info">
                    <div className="team-avatar">
                      {team.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 style={{ color: '#fff', fontSize: '18px' }}>{team.name}</h3>
                      <span style={{ fontSize: '11px', color: 'var(--accent-color)', fontWeight: 'bold' }}>ACTIVE DIVISION</span>
                    </div>
                  </div>

                  <div className="team-actions-wrap">
                    <button
                      className="delete-team-btn"
                      onClick={() => handleEditClick(team)}
                      title="Manage Team Details"
                      style={{ color: 'var(--accent-color)', background: 'rgba(102,252,241,0.05)', padding: '6px', borderRadius: '6px' }}
                    >
                      <Edit size={14} />
                    </button>
                    <button
                      className="delete-team-btn"
                      onClick={() => handleDeleteClick(team.id, team.name)}
                      title="Disband Team"
                      style={{ color: 'var(--danger)', background: 'rgba(255,110,110,0.05)', padding: '6px', borderRadius: '6px' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Team Manager details */}
                <div className="team-manager-section">
                  <div className="manager-card-mini">
                    <div className="manager-avatar-mini">
                      {teamLeader ? teamLeader.avatar || teamLeader.name.substring(0, 2).toUpperCase() : '?'}
                    </div>
                    <div className="manager-details-mini">
                      <span style={{ fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-secondary)' }}>Team Leader (Head)</span>
                      <strong>{teamLeader ? teamLeader.name : 'No Leader Assigned'}</strong>
                      <span>{teamLeader ? teamLeader.email : 'Check staff rosters'}</span>
                    </div>
                  </div>
                </div>

                {/* Team Members (Roster People) */}
                <div className="team-manager-section" style={{ borderTop: 'none', paddingTop: '0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <span style={{ fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-secondary)' }}>
                    Team Members ({(team.memberIds || []).length})
                  </span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {teamMembers.length === 0 ? (
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                        No staff members assigned.
                      </span>
                    ) : (
                      teamMembers.map(m => (
                        <span key={m.id} style={{ fontSize: '11px', background: 'rgba(102, 252, 241, 0.05)', border: '1px solid rgba(102, 252, 241, 0.15)', color: 'var(--accent-color)', padding: '3px 8px', borderRadius: '12px' }}>
                          {m.name}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                {/* Associated Events List */}
                <div className="team-events-section">
                  <h4>
                    <span>Managed Events ({teamEvents.length})</span>
                  </h4>
                  
                  <div className="team-events-list">
                    {teamEvents.length === 0 ? (
                      <div className="no-events-tag">
                        No corporate events managed by this division.
                      </div>
                    ) : (
                      teamEvents.map(evt => (
                        <div key={evt.id} className="team-event-item" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', borderRadius: '8px', marginBottom: '8px' }}>
                          <div>
                            <strong style={{ color: '#fff', fontSize: '13px', display: 'block' }}>{evt.title}</strong>
                            <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', marginTop: '2px' }}>
                              {evt.date} • {evt.location || 'No Venue'}
                            </span>
                          </div>
                          <span style={{ fontSize: '10px', background: 'rgba(102,252,241,0.05)', color: 'var(--accent-color)', padding: '2px 8px', borderRadius: '12px', fontWeight: 'bold' }}>
                            {evt.progressStage || 'Planning'}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Quick Actions Footer */}
                <div className="card-footer-actions" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <button 
                    className="btn btn-outline assign-btn-small"
                    onClick={() => handleAssignClick(team)}
                    style={{ borderColor: 'rgba(255,255,255,0.1)', color: '#fff' }}
                  >
                    <PlusCircle size={13} style={{ marginRight: '6px' }} /> Assign Event
                  </button>
                  <button 
                    className="btn btn-outline assign-btn-small"
                    onClick={() => handlePeopleClick(team)}
                    style={{ borderColor: 'rgba(102,252,241,0.2)', color: 'var(--accent-color)', background: 'rgba(102,252,241,0.02)' }}
                  >
                    <Users size={13} style={{ marginRight: '6px' }} /> Manage People
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── CREATE TEAM MODAL ── */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content animate-fade-in" style={{ maxWidth: '420px' }}>
            <div className="modal-header">
              <h2>Register Corporate Division</h2>
              <button className="close-btn" onClick={() => setShowAddModal(false)}>
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="onboard-form">
              <div className="input-group">
                <label>Division Name</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. VIP Concert Coordination"
                  value={teamForm.name}
                  onChange={e => setTeamForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>

              <div className="input-group">
                <label>Assign Division Lead (Head Manager)</label>
                <select
                  className="input-field select-field"
                  value={teamForm.managerId}
                  onChange={e => setTeamForm(prev => ({ ...prev, managerId: e.target.value }))}
                  required
                >
                  <option value="" disabled>Choose a leader...</option>
                  {managers.map(m => (
                    <option key={m.id} value={m.id}>{m.name} ({getRoleLabel(m.role)})</option>
                  ))}
                </select>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }}>
                <Users size={16} /> Deploy Corporate Team
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── EDIT TEAM MODAL ── */}
      {showEditModal && selectedTeam && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content animate-fade-in" style={{ maxWidth: '420px' }}>
            <div className="modal-header">
              <h2>Manage Division Settings</h2>
              <button className="close-btn" onClick={() => { setShowEditModal(false); setSelectedTeam(null); }}>
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="onboard-form">
              <div className="input-group">
                <label>Division Name</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. VIP Concert Coordination"
                  value={editTeamForm.name}
                  onChange={e => setEditTeamForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>

              <div className="input-group">
                <label>Assign Division Lead (Head Manager)</label>
                <select
                  className="input-field select-field"
                  value={editTeamForm.managerId}
                  onChange={e => setEditTeamForm(prev => ({ ...prev, managerId: e.target.value }))}
                  required
                >
                  {managers.map(m => (
                    <option key={m.id} value={m.id}>{m.name} ({getRoleLabel(m.role)})</option>
                  ))}
                </select>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }}>
                <Users size={16} /> Save Division Settings
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── ASSIGN EVENT MODAL ── */}
      {showAssignModal && selectedTeam && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content animate-fade-in" style={{ maxWidth: '420px' }}>
            <div className="modal-header">
              <h2>Assign Event to {selectedTeam.name}</h2>
              <button className="close-btn" onClick={() => { setShowAssignModal(false); setSelectedTeam(null); }}>
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleAssignSubmit} className="onboard-form">
              <div className="input-group">
                <label>Select Unmanaged Event</label>
                <select
                  className="input-field select-field"
                  value={selectedEventId}
                  onChange={e => setSelectedEventId(e.target.value)}
                  required
                >
                  <option value="" disabled>Select an event to delegate...</option>
                  {events.map(ev => (
                    <option key={ev.id} value={ev.id}>{ev.title} {ev.teamId ? '(Managed by other team)' : '(Unassigned)'}</option>
                  ))}
                </select>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }}>
                <Calendar size={16} /> Delegate Management Roster
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── MANAGE TEAM PEOPLE MODAL ── */}
      {showPeopleModal && selectedTeam && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content animate-fade-in" style={{ maxWidth: '440px' }}>
            <div className="modal-header">
              <h2>Manage {selectedTeam.name} People</h2>
              <button className="close-btn" onClick={() => { setShowPeopleModal(false); setSelectedTeam(null); }}>
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handlePeopleSubmit} className="onboard-form">
              <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '12px' }}>
                Select staff members to deploy to this division. Click to toggle selection.
              </p>

              <div className="scrollable" style={{ maxHeight: '260px', overflowY: 'auto', paddingRight: '4px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {eligibleStaff.length === 0 ? (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '12px', textAlign: 'center', padding: '20px' }}>
                    No staff members registered in directory.
                  </p>
                ) : (
                  eligibleStaff.map(member => {
                    const isChecked = peopleFormState.includes(member.id);
                    return (
                      <div 
                        key={member.id} 
                        onClick={() => togglePeopleFormState(member.id)}
                        style={{
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'space-between', 
                          padding: '12px', 
                          background: isChecked ? 'rgba(102, 252, 241, 0.04)' : 'rgba(255, 255, 255, 0.01)', 
                          border: `1px solid ${isChecked ? 'var(--accent-color)' : 'var(--border-color)'}`, 
                          borderRadius: '8px',
                          cursor: 'pointer',
                          transition: 'all 0.2s'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div className="manager-avatar-mini">
                            {member.avatar}
                          </div>
                          <div>
                            <strong style={{ color: isChecked ? 'var(--accent-color)' : '#fff', fontSize: '13px' }}>{member.name}</strong>
                            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)' }}>{member.email}</span>
                          </div>
                        </div>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}} // toggled by parent div click
                          style={{
                            width: '18px',
                            height: '18px',
                            accentColor: 'var(--accent-color)',
                            cursor: 'pointer'
                          }}
                        />
                      </div>
                    );
                  })
                )}
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }}>
                <UserCheck size={16} /> Synchronize Division Roster
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
