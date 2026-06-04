import React, { useState } from 'react';
import { useEventContext } from '../context/EventContext';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { Search, ChevronDown, ChevronUp, UserMinus, Phone, Mail, FileText, CalendarDays, CheckCircle, Clock } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import './Attendees.css';

export default function Attendees() {
  const { events: allEvents, bookings: allBookings, cancelBooking, checkInAttendee, teams = [] } = useEventContext();
  const { user } = useAuth();
  const { notify } = useNotification();

  const managedTeam = teams.find(t => t.managerId === user?.id);
  const isManager = user?.role === 'event_manager' && managedTeam;

  const events = isManager ? allEvents.filter(e => e.teamId === managedTeam.id) : allEvents;
  const bookings = isManager ? allBookings.filter(b => events.some(e => e.id === b.eventId)) : allBookings;

  const [searchQuery, setSearchQuery] = useState('');
  const [expandedEventId, setExpandedEventId] = useState(null);

  const toggleEventExpand = (eventId) => {
    setExpandedEventId(prev => (prev === eventId ? null : eventId));
  };

  const handleRemoveAttendee = (bookingId, attendeeName, eventTitle) => {
    if (window.confirm(`Are you sure you want to remove "${attendeeName}" from "${eventTitle}"?`)) {
      const result = cancelBooking(bookingId);
      if (result.success) {
        notify.success('Attendee Removed', `"${attendeeName}" was removed from the roster.`);
      } else {
        notify.error('Removal Failed', result.message);
      }
    }
  };

  const handleCheckInToggle = (bookingId, currentStatus, name) => {
    checkInAttendee(bookingId, !currentStatus);
    if (!currentStatus) {
      notify.success('Attendee Checked In', `${name} has been checked into the event successfully.`);
    } else {
      notify.info('Check-In Cancelled', `${name}'s check-in status was reset to pending.`);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="section-header" style={{ marginBottom: '24px' }}>
        <div>
          <h1>Attendee Registrations & Check-In</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>Roster management for registered attendees. Mark participants as checked in dynamically.</p>
        </div>
      </div>

      {/* Roster Search Bar */}
      <div className="glass-panel search-box-attendees" style={{ marginBottom: '24px', padding: '12px 18px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <Search size={18} style={{ color: 'var(--text-secondary)', opacity: 0.6 }} />
        <input
          id="attendee-search-input"
          type="text"
          placeholder="Search registrations by attendee name, email, or contact number..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          style={{ background: 'none', border: 'none', color: '#fff', outline: 'none', width: '100%', fontSize: '14px' }}
        />
      </div>

      {/* Events Roster Layout */}
      <div className="attendees-roster-list">
        {events.length === 0 ? (
          <div className="glass-panel empty-attendees" style={{ padding: '48px 32px', textAlign: 'center' }}>
            <CalendarDays size={40} style={{ opacity: 0.5, marginBottom: '12px' }} />
            <h3>No Active Events</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Create events to track their registrant lists here.</p>
          </div>
        ) : (
          events.map(event => {
            const eventBookings = bookings.filter(b => b.eventId === event.id);
            
            // Search filter within this event's bookings
            const filteredEventBookings = eventBookings.filter(b => {
              const query = searchQuery.toLowerCase();
              return b.userName.toLowerCase().includes(query) ||
                     b.userEmail.toLowerCase().includes(query) ||
                     (b.userPhone && b.userPhone.includes(query)) ||
                     (b.notes && b.notes.toLowerCase().includes(query));
            });

            // Expand matching events automatically if search query matches their attendees
            const isExpanded = expandedEventId === event.id || (searchQuery && filteredEventBookings.length > 0);
            
            return (
              <div key={event.id} className="glass-panel roster-event-card">
                <button
                  className="roster-card-header"
                  onClick={() => toggleEventExpand(event.id)}
                >
                  <div className="roster-header-info">
                    <h3>{event.title}</h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '4px' }}>
                      📅 {format(parseISO(event.date), 'MMM d, yyyy')} | 🏢 {event.location || 'Online'}
                    </p>
                  </div>
                  <div className="roster-header-right">
                    <span className="attendees-count-badge">
                      {eventBookings.length} Registered
                    </span>
                    {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </div>
                </button>

                {isExpanded && (
                  <div className="roster-body animate-fade-in">
                    {filteredEventBookings.length === 0 ? (
                      <div className="empty-roster-body" style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px' }}>
                        {eventBookings.length === 0 
                          ? 'No registrations logged for this event.' 
                          : 'No registrants match your search query.'}
                      </div>
                    ) : (
                      <div className="table-responsive">
                        <table className="attendees-table">
                          <thead>
                            <tr>
                              <th>Name</th>
                              <th>Email</th>
                              <th>Phone</th>
                              <th>Notes</th>
                              <th>Check-In Status</th>
                              <th style={{ textAlign: 'right' }}>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredEventBookings.map(booking => (
                              <tr key={booking.id}>
                                <td className="td-name">
                                  <div className="attendee-avatar-mini">
                                    {booking.userName.substring(0, 2).toUpperCase()}
                                  </div>
                                  <strong>{booking.userName}</strong>
                                </td>
                                <td>
                                  <span className="table-meta-item"><Mail size={12} /> {booking.userEmail}</span>
                                </td>
                                <td>
                                  {booking.userPhone ? (
                                    <span className="table-meta-item"><Phone size={12} /> {booking.userPhone}</span>
                                  ) : (
                                    <span style={{ opacity: 0.4 }}>—</span>
                                  )}
                                </td>
                                <td className="td-notes">
                                  {booking.notes ? (
                                    <span className="table-meta-item notes-text" title={booking.notes}>
                                      <FileText size={12} /> {booking.notes}
                                    </span>
                                  ) : (
                                    <span style={{ opacity: 0.4 }}>—</span>
                                  )}
                                </td>
                                <td>
                                  <button
                                    className={`checkin-status-badge ${booking.checkedIn ? 'checked' : 'pending'}`}
                                    onClick={() => handleCheckInToggle(booking.id, booking.checkedIn, booking.userName)}
                                    title="Click to toggle check-in state"
                                  >
                                    {booking.checkedIn ? (
                                      <>
                                        <CheckCircle size={12} /> Checked In
                                      </>
                                    ) : (
                                      <>
                                        <Clock size={12} /> Pending
                                      </>
                                    )}
                                  </button>
                                </td>
                                <td style={{ textAlign: 'right' }}>
                                  <button
                                    className="btn-remove-attendee"
                                    onClick={() => handleRemoveAttendee(booking.id, booking.userName, event.title)}
                                    title="Cancel booking / Remove attendee"
                                  >
                                    <UserMinus size={15} /> Remove
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
