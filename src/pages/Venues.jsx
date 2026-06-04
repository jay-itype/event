import React, { useState } from 'react';
import { useEventContext } from '../context/EventContext';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { Landmark, Calendar, Check, AlertTriangle, HelpCircle, Plus, Search, ShieldCheck, X } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import './Venues.css';

export default function Venues() {
  const { venues, events, checkScheduleConflict, addVenue } = useEventContext();
  const { user } = useAuth();
  const { notify } = useNotification();

  // Modals visibility
  const [showAddModal, setShowAddModal] = useState(false);

  // Form state for adding venue
  const [venueForm, setVenueForm] = useState({
    name: '',
    type: 'Grounds',
    capacity: '',
    fee: ''
  });

  // Conflict checker form
  const [conflictForm, setConflictForm] = useState({
    venueId: venues[0]?.id || '',
    date: '',
    time: '',
    duration: '3'
  });

  const [conflictResult, setConflictResult] = useState(null);

  const handleConflictCheck = (e) => {
    e.preventDefault();
    if (!conflictForm.date || !conflictForm.time) {
      setConflictResult({
        checked: true,
        conflict: true,
        message: 'Please complete all form parameters.'
      });
      return;
    }

    const res = checkScheduleConflict(
      conflictForm.venueId,
      conflictForm.date,
      conflictForm.time,
      parseFloat(conflictForm.duration)
    );

    if (res.conflict) {
      setConflictResult({
        checked: true,
        conflict: true,
        message: res.message
      });
    } else {
      setConflictResult({
        checked: true,
        conflict: false,
        message: 'Excellent! No overlaps found. This slot is 100% available!'
      });
    }
  };

  // Add Dynamic Venue Submit
  const handleAddVenueSubmit = (e) => {
    e.preventDefault();
    if (!venueForm.name.trim() || !venueForm.capacity || !venueForm.fee) return;

    const res = addVenue({
      name: venueForm.name,
      type: venueForm.type,
      capacity: parseInt(venueForm.capacity, 10),
      fee: parseFloat(venueForm.fee)
    });

    if (res.success) {
      notify.success('Venue Registered! 🏛️', `"${res.venue.name}" is now ready for event assignments.`);
      setShowAddModal(false);
      setVenueForm({ name: '', type: 'Grounds', capacity: '', fee: '' });
      
      // Auto-update conflict checker selection default if it was empty
      if (!conflictForm.venueId) {
        setConflictForm(prev => ({ ...prev, venueId: res.venue.id }));
      }
    }
  };

  // Get booked slots for a specific venue
  const getBookedSlots = (venueId) => {
    return events.filter(e => e.venueId === venueId);
  };

  const isAuthorized = ['super_admin', 'event_manager', 'venue_manager'].includes(user?.role);
  const canAddVenue = ['super_admin', 'venue_manager'].includes(user?.role);

  if (!isAuthorized) {
    return (
      <div className="glass-panel error-panel animate-fade-in" style={{ padding: '40px', textAlign: 'center', marginTop: '40px' }}>
        <Landmark size={48} color="var(--danger)" style={{ marginBottom: '16px' }} />
        <h2>Access Denied</h2>
        <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>
          You do not have the required permissions to view the Venue & Scheduling panel. Please contact your administrator.
        </p>
      </div>
    );
  }

  return (
    <div className="venues-container animate-fade-in">
      <div className="venues-header-row">
        <div>
          <h1>Venue & Schedule Management</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>Monitor grounds/auditoriums, check live reservation slots, and simulate schedule clashing.</p>
        </div>
        {canAddVenue && (
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)} id="add-venue-btn">
            <Plus size={18} /> Register Venue
          </button>
        )}
      </div>

      <div className="venues-details-grid">
        {/* Venues status ledger */}
        <div className="glass-panel venues-list-card">
          <h3>Active Properties ({venues.length})</h3>
          <div className="venues-scroll-wrap scrollable" style={{ maxHeight: '62vh', overflowY: 'auto' }}>
            {venues.map(v => {
              const bookedEvents = getBookedSlots(v.id);
              return (
                <div key={v.id} className="venue-status-item">
                  <div className="venue-item-info">
                    <div className="venue-icon-box">
                      <Landmark size={20} />
                    </div>
                    <div>
                      <h4>{v.name}</h4>
                      <span className="venue-meta-text">
                        Type: <strong>{v.type}</strong> • Max Capacity: <strong>{v.capacity}</strong> • Day Rent: <strong>${v.fee}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="venue-bookings-summary">
                    <div className="booking-badge-header">
                      {bookedEvents.length === 0 ? (
                        <span className="status-badge green">Vacant</span>
                      ) : (
                        <span className="status-badge orange">{bookedEvents.length} Active Slots</span>
                      )}
                    </div>
                    {bookedEvents.length > 0 && (
                      <div className="booked-slots-mini">
                        {bookedEvents.map(e => (
                          <div key={e.id} className="mini-slot-log">
                            <strong>{e.title}</strong>
                            <span>{format(parseISO(e.date), 'MMM d, yyyy')} at {e.time} ({e.duration || 3}h)</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Schedule overlap tester */}
        <div className="glass-panel conflict-checker-card">
          <h3>Schedule Conflict Simulator</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '4px', marginBottom: '20px' }}>
            Choose a location, date, and hours to check for overlaps inside the active booking calendars.
          </p>

          <form onSubmit={handleConflictCheck} className="conflict-form">
            <div className="input-group">
              <label>Select Venue</label>
              <select
                className="input-field select-field"
                value={conflictForm.venueId}
                onChange={e => setConflictForm(prev => ({ ...prev, venueId: e.target.value }))}
                required
              >
                {venues.map(v => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </select>
            </div>

            <div className="input-group">
              <label>Simulation Date</label>
              <input
                type="date"
                className="input-field"
                value={conflictForm.date}
                onChange={e => setConflictForm(prev => ({ ...prev, date: e.target.value }))}
                required
              />
            </div>

            <div className="input-group-row">
              <div className="input-group" style={{ flex: 1.2 }}>
                <label>Start Time</label>
                <input
                  type="time"
                  className="input-field"
                  value={conflictForm.time}
                  onChange={e => setConflictForm(prev => ({ ...prev, time: e.target.value }))}
                  required
                />
              </div>

              <div className="input-group" style={{ flex: 1 }}>
                <label>Hours Block</label>
                <select
                  className="input-field select-field"
                  value={conflictForm.duration}
                  onChange={e => setConflictForm(prev => ({ ...prev, duration: e.target.value }))}
                >
                  <option value="1">1 hour</option>
                  <option value="2">2 hours</option>
                  <option value="3">3 hours</option>
                  <option value="4">4 hours</option>
                  <option value="6">6 hours</option>
                  <option value="8">8 hours</option>
                </select>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }}>
              <ShieldCheck size={16} /> Run Conflict Validation
            </button>
          </form>

          {/* Test results overlay */}
          {conflictResult && (
            <div className={`simulation-result glass-panel ${conflictResult.conflict ? 'failed' : 'passed'}`}>
              <div className="sim-result-icon">
                {conflictResult.conflict ? (
                  <AlertTriangle size={20} color="var(--danger)" />
                ) : (
                  <Check size={20} color="var(--accent-color)" />
                )}
              </div>
              <div>
                <h5>{conflictResult.conflict ? 'Overlap Detected' : 'Schedule Validated'}</h5>
                <p>{conflictResult.message}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── REGISTER VENUE MODAL ── */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content animate-fade-in">
            <div className="modal-header">
              <h2>Register New Venue Property</h2>
              <button className="close-btn" onClick={() => setShowAddModal(false)}>
                <X size={22} />
              </button>
            </div>
            <form onSubmit={handleAddVenueSubmit}>
              <div className="input-group">
                <label>Venue Name</label>
                <input
                  type="text"
                  required
                  className="input-field"
                  placeholder="e.g. Grand Crystal Arena"
                  value={venueForm.name}
                  onChange={e => setVenueForm({ ...venueForm, name: e.target.value })}
                />
              </div>

              <div className="input-group">
                <label>Venue Type</label>
                <select
                  className="input-field select-field"
                  value={venueForm.type}
                  onChange={e => setVenueForm({ ...venueForm, type: e.target.value })}
                >
                  <option value="Grounds">Grounds</option>
                  <option value="Auditoriums">Auditoriums</option>
                  <option value="Indoor Halls">Indoor Halls</option>
                  <option value="Outdoor Venues">Outdoor Venues</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="input-group">
                  <label>Max Attendee Capacity</label>
                  <input
                    type="number"
                    required
                    min="1"
                    className="input-field"
                    placeholder="e.g. 500"
                    value={venueForm.capacity}
                    onChange={e => setVenueForm({ ...venueForm, capacity: e.target.value })}
                  />
                </div>

                <div className="input-group">
                  <label>Daily Rent Fee (USD)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    className="input-field"
                    placeholder="e.g. 1200"
                    value={venueForm.fee}
                    onChange={e => setVenueForm({ ...venueForm, fee: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-actions" style={{ marginTop: '24px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Register Property</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
