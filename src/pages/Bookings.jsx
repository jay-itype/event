import React, { useState } from 'react';
import { useEventContext } from '../context/EventContext';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { CalendarDays, Clock, MapPin, XCircle, Search, Inbox, ShieldCheck } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import './Bookings.css';

export default function Bookings() {
  const { bookings, events, cancelBooking, teams = [] } = useEventContext();
  const { user } = useAuth();
  const { notify } = useNotification();
  const [searchQuery, setSearchQuery] = useState('');

  const isClient = user?.role === 'client';
  const managedTeam = teams.find(t => t.managerId === user?.id);
  const isManager = user?.role === 'event_manager' && managedTeam;
  const isAdminOrFinance = ['super_admin', 'finance_manager'].includes(user?.role);

  // Filter bookings based on role
  const getRoleFilteredBookings = () => {
    if (isClient) {
      return bookings.filter(b => b.userId === user?.id);
    }
    if (isManager) {
      return bookings.filter(b => {
        const ev = events.find(e => e.id === b.eventId);
        return ev && ev.teamId === managedTeam.id;
      });
    }
    if (isAdminOrFinance) {
      return bookings;
    }
    return bookings;
  };

  const activeBookings = getRoleFilteredBookings();

  const handleCancelClick = (bookingId, eventTitle, userName) => {
    const confirmationMsg = isClient 
      ? `Are you sure you want to cancel your reservation for "${eventTitle}"?`
      : `Are you sure you want to cancel "${userName}"'s reservation for "${eventTitle}"?`;

    if (window.confirm(confirmationMsg)) {
      const result = cancelBooking(bookingId);
      if (result.success) {
        notify.success('Booking Cancelled 🚫', `Reservation for "${eventTitle}" has been cancelled.`);
      } else {
        notify.error('Cancellation Failed', result.message);
      }
    }
  };

  // Filterbookings by search query
  const filteredBookings = activeBookings.filter(b => {
    const event = events.find(e => e.id === b.eventId);
    if (!event) return false;
    
    const query = searchQuery.toLowerCase();
    return event.title.toLowerCase().includes(query) ||
           (event.location && event.location.toLowerCase().includes(query)) ||
           b.userName.toLowerCase().includes(query);
  });

  return (
    <div className="animate-fade-in">
      <div className="section-header" style={{ marginBottom: '24px' }}>
        <div>
          <h1>{isClient ? 'My Bookings' : isAdminOrFinance ? 'All Corporate Bookings' : 'Team Booking Logs'}</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>
            {isClient 
              ? 'View, track, and manage your personalized event registrations.'
              : 'Monitor ticket registrations, check active sales lists, and manage cancellations.'}
          </p>
        </div>
      </div>

      {/* Search Input Box */}
      <div className="glass-panel search-box-bookings" style={{ marginBottom: '24px', padding: '12px 18px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <Search size={18} style={{ color: 'var(--text-secondary)', opacity: 0.6 }} />
        <input
          id="booking-search-input"
          type="text"
          placeholder={isClient ? "Filter registrations by event name or venue..." : "Filter bookings by event name, venue, or attendee name..."}
          className="search-input"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          style={{ background: 'none', border: 'none', color: '#fff', outline: 'none', width: '100%', fontSize: '14px' }}
        />
      </div>

      {/* Bookings List Layout */}
      <div className="bookings-stack">
        {filteredBookings.length === 0 ? (
          <div className="glass-panel empty-bookings" style={{ padding: '48px 32px', textAlign: 'center' }}>
            <Inbox size={40} style={{ opacity: 0.5, marginBottom: '12px' }} />
            <h3>No Bookings Found</h3>
            <p style={{ color: 'var(--text-secondary)' }}>
              {searchQuery ? 'Try matching another keyword query.' : isClient ? "You haven't reserved any tickets yet. Explore active events!" : "No registrations found."}
            </p>
          </div>
        ) : (
          filteredBookings.map(booking => {
            const event = events.find(e => e.id === booking.eventId);
            if (!event) return null;

            const dateObj = parseISO(event.date);

            return (
              <div key={booking.id} className="glass-panel booking-card animate-fade-in" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px', marginBottom: '16px', gap: '16px', flexWrap: 'wrap' }}>
                <div className="booking-card-main" style={{ display: 'flex', gap: '20px', flex: 1, minWidth: '280px' }}>
                  <div className="booking-date-badge" style={{ background: 'rgba(102,252,241,0.05)', border: '1px solid var(--border-color)', borderRadius: '10px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '60px', height: '60px', minWidth: '60px' }}>
                    <span className="month" style={{ color: 'var(--accent-color)', fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase' }}>{format(dateObj, 'MMM')}</span>
                    <span className="day" style={{ color: '#fff', fontSize: '20px', fontWeight: 'bold' }}>{format(dateObj, 'dd')}</span>
                  </div>

                  <div className="booking-event-details" style={{ flex: 1 }}>
                    <div className="booking-status-header" style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', marginBottom: '8px', fontSize: '11px', color: 'var(--text-secondary)' }}>
                      <span className="verified-badge" style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(46, 204, 113, 0.1)', color: 'var(--success)', padding: '2px 8px', borderRadius: '12px', fontWeight: 'bold' }}><ShieldCheck size={13} /> Active Booking</span>
                      {!isClient && <span className="attendee-name-tag" style={{ color: 'var(--accent-color)', fontWeight: 'bold' }}>Attendee: {booking.userName}</span>}
                      <span className="booking-timestamp">Registered on: {format(new Date(booking.timestamp), 'MMM d, yyyy h:mm a')}</span>
                    </div>

                    <h3 style={{ fontSize: '18px', margin: '4px 0 8px 0', color: '#fff' }}>{event.title}</h3>

                    <div className="booking-meta-row" style={{ display: 'flex', gap: '16px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                      <div className="meta-item" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Clock size={14} color="var(--accent-color)" />
                        <span>{event.time}</span>
                      </div>
                      {event.location && (
                        <div className="meta-item" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <MapPin size={14} color="var(--accent-color)" />
                          <span>{event.location}</span>
                        </div>
                      )}
                    </div>

                    {booking.notes && (
                      <div className="booking-notes-alert" style={{ marginTop: '12px', padding: '10px 14px', background: 'rgba(255,255,255,0.02)', borderLeft: '3px solid var(--accent-color)', borderRadius: '4px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                        <strong>{isClient ? 'My Notes:' : 'Attendee Notes:'}</strong> {booking.notes}
                      </div>
                    )}
                  </div>
                </div>

                <div className="booking-actions">
                  <button
                    className="btn btn-danger cancel-booking-btn"
                    onClick={() => handleCancelClick(booking.id, event.title, booking.userName)}
                  >
                    <XCircle size={16} /> {isClient ? 'Cancel Reservation' : 'Cancel Ticket'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
