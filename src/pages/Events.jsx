import React, { useState } from 'react';
import { useEventContext } from '../context/EventContext';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { sendTwilioNotification } from '../utils/twilio';
import {
  CalendarDays, Clock, Users, Plus, X, Trash2, Ticket,
  MapPin, Tag, Search, Filter, Edit, CheckCircle, Info, Landmark, DollarSign, Eye, EyeOff
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import './Events.css';

const CATEGORIES = ['All', 'Concert events', 'Sports events', 'Corporate events', 'Community events'];

export default function Events() {
  const { events, addEvent, updateEvent, deleteEvent, bookEvent, venues, teams = [] } = useEventContext();
  const { user, users } = useAuth();
  const { notify } = useNotification();

  // Modals visibility
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showBookModal, setShowBookModal] = useState(false);

  // Active/Target states
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const canManage = ['super_admin', 'event_manager'].includes(user?.role);
  const managedTeam = teams.find(t => t.managerId === user?.id);

  // Form states
  const [formData, setFormData] = useState({
    title: '',
    date: '',
    time: '',
    duration: '3', // Default 3 hours
    capacity: '',
    venueId: venues[0]?.id || '',
    price: '0', // Default ticket price
    category: 'Concert events',
    description: '',
    published: true,
    progressStage: 'Planning Stage',
    teamId: '',
    clientId: ''
  });

  const [bookData, setBookData] = useState({
    name: '',
    email: '',
    phone: '',
    notes: ''
  });

  // Handle Event Creation
  const handleCreateSubmit = (e) => {
    e.preventDefault();

    const assignedTeamId = user?.role === 'event_manager' && managedTeam ? managedTeam.id : formData.teamId;

    const res = addEvent({
      ...formData,
      capacity: parseInt(formData.capacity, 10),
      price: parseFloat(formData.price) || 0,
      duration: parseFloat(formData.duration) || 3,
      teamId: assignedTeamId,
      createdBy: user?.id || 'admin'
    });

    if (res.success) {
      notify.success('Event Created! 🎉', `"${res.event.title}" is now open for bookings.`);
      setShowCreateModal(false);
      resetEventForm();
    } else {
      notify.error('Schedule Conflict', res.message);
    }
  };

  // Handle Event Modification
  const handleEditSubmit = (e) => {
    e.preventDefault();
    if (!selectedEvent) return;

    const assignedTeamId = user?.role === 'event_manager' && managedTeam ? managedTeam.id : formData.teamId;

    const res = updateEvent(selectedEvent.id, {
      ...formData,
      capacity: parseInt(formData.capacity, 10),
      price: parseFloat(formData.price) || 0,
      duration: parseFloat(formData.duration) || 3,
      teamId: assignedTeamId
    });

    if (res.success) {
      notify.success('Event Updated', `"${formData.title}" has been modified successfully.`);
      setShowEditModal(false);
      resetEventForm();
    } else {
      notify.error('Schedule Conflict', res.message);
    }
  };

  // Handle Booking Submit & Trigger Notifications
  const handleBookSubmit = async (e) => {
    e.preventDefault();
    if (!selectedEvent) return;

    // Trigger local state booking
    const result = bookEvent(selectedEvent.id, bookData, user?.id);

    if (result.success) {
      notify.success('Registration Confirmed! 🎟️', `You're registered for "${selectedEvent.title}".`);
      
      // Auto-trigger Twilio SMS/WhatsApp notifications in the background
      if (bookData.phone) {
        const formattedDate = format(parseISO(selectedEvent.date), 'MMM d, yyyy');
        
        notify.info('Notification Sending', `Dispatching Twilio alert to ${bookData.phone}...`);

        const smsResult = await sendTwilioNotification(bookData.phone, {
          name: bookData.name,
          eventTitle: selectedEvent.title,
          eventDate: formattedDate,
          eventTime: selectedEvent.time
        });

        if (smsResult.success) {
          notify.success('Message Dispatched', smsResult.message);
        } else {
          notify.warning('Gateway Warning', `Booking succeeded, but Twilio notification failed: ${smsResult.message}`);
        }
      }
    } else {
      notify.error('Registration Failed', result.message);
    }

    setShowBookModal(false);
    resetBookForm();
  };

  const handleEditClick = (event) => {
    setSelectedEvent(event);
    setFormData({
      title: event.title,
      date: event.date,
      time: event.time,
      duration: (event.duration || 3).toString(),
      capacity: event.capacity,
      venueId: event.venueId || venues[0]?.id || '',
      price: (event.price || 0).toString(),
      category: event.category || 'Concert events',
      description: event.description,
      published: event.published !== false,
      progressStage: event.progressStage || 'Planning Stage',
      teamId: event.teamId || '',
      clientId: event.clientId || ''
    });
    setShowEditModal(true);
  };

  const handleBookClick = (event) => {
    setSelectedEvent(event);
    setBookData({
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      notes: ''
    });
    setShowBookModal(true);
  };

  const resetEventForm = () => {
    setFormData({
      title: '',
      date: '',
      time: '',
      duration: '3',
      capacity: '',
      venueId: venues[0]?.id || '',
      price: '0',
      category: 'Concert events',
      description: '',
      published: true,
      teamId: '',
      clientId: ''
    });
    setSelectedEvent(null);
  };

  const resetBookForm = () => {
    setBookData({ name: '', email: '', phone: '', notes: '' });
    setSelectedEvent(null);
  };

  // Filtered Events Lists
  const filteredEvents = events.filter(e => {
    // Clients only see published events
    if (!canManage && e.published === false) return false;

    // Team Manager can only see their team's events
    if (user?.role === 'event_manager' && managedTeam && e.teamId !== managedTeam.id) {
      return false;
    }

    const matchesSearch = e.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          e.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (e.location && e.location.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = selectedCategory === 'All' || e.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="events-header-row">
        <div>
          <h1>Event Board</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>Create events, manage scheduling, assign venues, and track bookings.</p>
        </div>
        {canManage && (
          <button className="btn btn-primary" onClick={() => { resetEventForm(); setShowCreateModal(true); }} id="create-event-btn">
            <Plus size={18} /> Create Event
          </button>
        )}
      </div>

      {/* Search and Filters */}
      <div className="glass-panel search-filters-panel">
        <div className="search-box">
          <Search size={18} />
          <input
            id="event-search-input"
            type="text"
            placeholder="Search by title, location or keywords..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="category-tabs scrollable">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              className={`category-tab-btn ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Events Grid */}
      <div className="events-grid">
        {filteredEvents.length === 0 ? (
          <div className="glass-panel empty-events">
            <Info size={40} style={{ opacity: 0.5 }} />
            <h3>No Events Found</h3>
            <p>Try refining your query search or select another category filter.</p>
          </div>
        ) : (
          filteredEvents.map(event => {
            const fillPercentage = (event.booked / event.capacity) * 100;
            const isFull = event.booked >= event.capacity;

            return (
              <div key={event.id} className="glass-panel event-full-card animate-fade-in">
                <div className="event-card-header">
                  <span className="category-badge">{event.category || 'Event'}</span>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    {canManage && (
                      <span className={`status-badge-mini ${event.published !== false ? 'published' : 'draft'}`}>
                        {event.published !== false ? 'Published' : 'Draft'}
                      </span>
                    )}
                    {isFull ? (
                      <span className="full-badge">Sold Out</span>
                    ) : (
                      <span className="open-badge">{event.capacity - event.booked} left</span>
                    )}
                  </div>
                </div>

                <h3>{event.title}</h3>
                
                <div className="event-meta">
                  <div className="meta-item">
                    <CalendarDays size={15} className="meta-icon" />
                    <span>{format(parseISO(event.date), 'MMMM d, yyyy')}</span>
                  </div>
                  <div className="meta-item">
                    <Clock size={15} className="meta-icon" />
                    <span>{event.time} ({event.duration || 3} hours)</span>
                  </div>
                  {event.location && (
                    <div className="meta-item">
                      <MapPin size={15} className="meta-icon" />
                      <span>{event.location}</span>
                    </div>
                  )}
                  <div className="meta-item">
                    <DollarSign size={15} className="meta-icon" />
                    <span>{event.price > 0 ? `$${event.price} Admission` : 'Free Event'}</span>
                  </div>
                </div>

                <p className="event-desc">{event.description}</p>

                <div className="event-occupancy-wrapper">
                  <div className="occupancy-labels">
                    <span>Capacity Fill</span>
                    <strong>{event.booked} / {event.capacity} seats</strong>
                  </div>
                  <div className="capacity-bar">
                    <div
                      className="capacity-fill"
                      style={{
                        width: `${fillPercentage}%`,
                        background: isFull ? 'var(--danger)' : 'var(--accent-color)'
                      }}
                    />
                  </div>
                </div>

                <div className="card-actions">
                  <button
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    disabled={isFull}
                    onClick={() => handleBookClick(event)}
                  >
                    <Ticket size={16} /> {isFull ? 'Fully Booked' : 'Book Ticket'}
                  </button>

                  {canManage && (
                    <>
                      <button
                        className="btn btn-outline edit-btn"
                        onClick={() => handleEditClick(event)}
                        title="Edit Event"
                      >
                        <Edit size={16} />
                      </button>

                      <button
                        className="btn btn-danger delete-btn"
                        onClick={() => {
                          if (window.confirm(`Are you sure you want to delete "${event.title}"?`)) {
                            deleteEvent(event.id);
                            notify.success('Event Deleted', `"${event.title}" has been deleted.`);
                          }
                        }}
                        title="Delete Event"
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ── CREATE MODAL ── */}
      {showCreateModal && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content animate-fade-in scrollable" style={{ maxHeight: '85vh', overflowY: 'auto' }}>
            <div className="modal-header">
              <h2>Create New Event</h2>
              <button className="close-btn" onClick={() => { setShowCreateModal(false); resetEventForm(); }}>
                <X size={22} />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="input-group">
                <label>Event Title</label>
                <input
                  id="create-title"
                  type="text"
                  required
                  className="input-field"
                  placeholder="e.g. Advanced Tech Workshop"
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="input-group">
                  <label>Date</label>
                  <input
                    id="create-date"
                    type="date"
                    required
                    className="input-field"
                    value={formData.date}
                    onChange={e => setFormData({ ...formData, date: e.target.value })}
                  />
                </div>
                <div className="input-group">
                  <label>Time</label>
                  <input
                    id="create-time"
                    type="time"
                    required
                    className="input-field"
                    value={formData.time}
                    onChange={e => setFormData({ ...formData, time: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="input-group">
                  <label>Duration (Hours)</label>
                  <select
                    className="input-field select-field"
                    value={formData.duration}
                    onChange={e => setFormData({ ...formData, duration: e.target.value })}
                  >
                    <option value="1">1 hour</option>
                    <option value="2">2 hours</option>
                    <option value="3">3 hours</option>
                    <option value="4">4 hours</option>
                    <option value="6">6 hours</option>
                    <option value="8">8 hours</option>
                  </select>
                </div>
                <div className="input-group">
                  <label>Category</label>
                  <select
                    id="create-category"
                    className="input-field select-field"
                    value={formData.category}
                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                  >
                    {CATEGORIES.filter(c => c !== 'All').map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '16px' }}>
                <div className="input-group">
                  <label>Assign Venue</label>
                  <select
                    className="input-field select-field"
                    value={formData.venueId}
                    onChange={e => setFormData({ ...formData, venueId: e.target.value })}
                    required
                  >
                    {venues.map(v => (
                      <option key={v.id} value={v.id}>{v.name} ({v.type})</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label>Ticket Price (USD)</label>
                  <input
                    type="number"
                    className="input-field"
                    placeholder="0"
                    min="0"
                    value={formData.price}
                    onChange={e => setFormData({ ...formData, price: e.target.value })}
                    required
                  />
                </div>
              </div>

              {user?.role === 'super_admin' && (
                <div className="input-group">
                  <label>Assign Managing Corporate Team</label>
                  <select
                    className="input-field select-field"
                    value={formData.teamId}
                    onChange={e => setFormData({ ...formData, teamId: e.target.value })}
                  >
                    <option value="">No Corporate Team Assigned</option>
                    {teams.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {canManage && (
                <div className="input-group">
                  <label>Assign Client / Event Owner</label>
                  <select
                    className="input-field select-field"
                    value={formData.clientId}
                    onChange={e => setFormData({ ...formData, clientId: e.target.value })}
                  >
                    <option value="">No Client Assigned (Public Ticketed Event)</option>
                    {users.filter(u => u.role === 'client').map(c => (
                      <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
                    ))}
                  </select>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '16px' }}>
                <div className="input-group">
                  <label>Total Capacity</label>
                  <input
                    id="create-capacity"
                    type="number"
                    required
                    min="1"
                    className="input-field"
                    placeholder="e.g. 50"
                    value={formData.capacity}
                    onChange={e => setFormData({ ...formData, capacity: e.target.value })}
                  />
                </div>
                <div className="input-group">
                  <label>Publish Status</label>
                  <select
                    className="input-field select-field"
                    value={formData.published ? 'true' : 'false'}
                    onChange={e => setFormData({ ...formData, published: e.target.value === 'true' })}
                  >
                    <option value="true">Published (Visible)</option>
                    <option value="false">Draft (Hidden)</option>
                  </select>
                </div>
              </div>

              <div className="input-group">
                <label>Description</label>
                <textarea
                  id="create-desc"
                  required
                  className="input-field scrollable"
                  rows="3"
                  placeholder="Describe your event highlights here..."
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <div className="form-actions" style={{ marginTop: '16px' }}>
                <button type="button" className="btn btn-outline" onClick={() => { setShowCreateModal(false); resetEventForm(); }}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Event</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── EDIT MODAL ── */}
      {showEditModal && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content animate-fade-in scrollable" style={{ maxHeight: '85vh', overflowY: 'auto' }}>
            <div className="modal-header">
              <h2>Modify Event Settings</h2>
              <button className="close-btn" onClick={() => { setShowEditModal(false); resetEventForm(); }}>
                <X size={22} />
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="input-group">
                <label>Event Title</label>
                <input
                  id="edit-title"
                  type="text"
                  required
                  className="input-field"
                  value={formData.title}
                  onChange={e => setFormData({ ...formData, title: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="input-group">
                  <label>Date</label>
                  <input
                    id="edit-date"
                    type="date"
                    required
                    className="input-field"
                    value={formData.date}
                    onChange={e => setFormData({ ...formData, date: e.target.value })}
                  />
                </div>
                <div className="input-group">
                  <label>Time</label>
                  <input
                    id="edit-time"
                    type="time"
                    required
                    className="input-field"
                    value={formData.time}
                    onChange={e => setFormData({ ...formData, time: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="input-group">
                  <label>Duration (Hours)</label>
                  <select
                    className="input-field select-field"
                    value={formData.duration}
                    onChange={e => setFormData({ ...formData, duration: e.target.value })}
                  >
                    <option value="1">1 hour</option>
                    <option value="2">2 hours</option>
                    <option value="3">3 hours</option>
                    <option value="4">4 hours</option>
                    <option value="6">6 hours</option>
                    <option value="8">8 hours</option>
                  </select>
                </div>
                <div className="input-group">
                  <label>Category</label>
                  <select
                    id="edit-category"
                    className="input-field select-field"
                    value={formData.category}
                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                  >
                    {CATEGORIES.filter(c => c !== 'All').map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '16px' }}>
                <div className="input-group">
                  <label>Assign Venue</label>
                  <select
                    className="input-field select-field"
                    value={formData.venueId}
                    onChange={e => setFormData({ ...formData, venueId: e.target.value })}
                    required
                  >
                    {venues.map(v => (
                      <option key={v.id} value={v.id}>{v.name} ({v.type})</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label>Ticket Price (USD)</label>
                  <input
                    type="number"
                    className="input-field"
                    min="0"
                    value={formData.price}
                    onChange={e => setFormData({ ...formData, price: e.target.value })}
                    required
                  />
                </div>
              </div>

              {user?.role === 'super_admin' && (
                <div className="input-group">
                  <label>Assign Managing Corporate Team</label>
                  <select
                    className="input-field select-field"
                    value={formData.teamId}
                    onChange={e => setFormData({ ...formData, teamId: e.target.value })}
                  >
                    <option value="">No Corporate Team Assigned</option>
                    {teams.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {canManage && (
                <div className="input-group">
                  <label>Assign Client / Event Owner</label>
                  <select
                    className="input-field select-field"
                    value={formData.clientId}
                    onChange={e => setFormData({ ...formData, clientId: e.target.value })}
                  >
                    <option value="">No Client Assigned (Public Ticketed Event)</option>
                    {users.filter(u => u.role === 'client').map(c => (
                      <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
                    ))}
                  </select>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '16px' }}>
                <div className="input-group">
                  <label>Total Capacity</label>
                  <input
                    id="edit-capacity"
                    type="number"
                    required
                    min="1"
                    className="input-field"
                    value={formData.capacity}
                    onChange={e => setFormData({ ...formData, capacity: e.target.value })}
                  />
                </div>
                <div className="input-group">
                  <label>Publish Status</label>
                  <select
                    className="input-field select-field"
                    value={formData.published ? 'true' : 'false'}
                    onChange={e => setFormData({ ...formData, published: e.target.value === 'true' })}
                  >
                    <option value="true">Published (Visible)</option>
                    <option value="false">Draft (Hidden)</option>
                  </select>
                </div>
              </div>

              <div className="input-group">
                <label>Live Progress Staging</label>
                <select
                  className="input-field select-field"
                  value={formData.progressStage || 'Planning Stage'}
                  onChange={e => setFormData({ ...formData, progressStage: e.target.value })}
                >
                  <option value="Planning Stage">Planning Stage (10%)</option>
                  <option value="Venue Confirmed">Venue Confirmed (35%)</option>
                  <option value="Ticket Sales Started">Ticket Sales Started (55%)</option>
                  <option value="Setup in Progress">Setup in Progress (75%)</option>
                  <option value="Event Live">Event Live (90%)</option>
                  <option value="Event Completed">Event Completed (100%)</option>
                </select>
              </div>

              <div className="input-group">
                <label>Description</label>
                <textarea
                  id="edit-desc"
                  required
                  className="input-field scrollable"
                  rows="3"
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <div className="form-actions" style={{ marginTop: '16px' }}>
                <button type="button" className="btn btn-outline" onClick={() => { setShowEditModal(false); resetEventForm(); }}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── BOOKING MODAL ── */}
      {showBookModal && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content animate-fade-in">
            <div className="modal-header">
              <h2>Confirm Booking Slot</h2>
              <button className="close-btn" onClick={() => { setShowBookModal(false); resetBookForm(); }}>
                <X size={22} />
              </button>
            </div>
            <form onSubmit={handleBookSubmit}>
              <div className="booking-info-alert glass-panel" style={{ padding: '14px', marginBottom: '20px' }}>
                <CalendarDays size={18} className="meta-icon" style={{ marginTop: '2px' }} />
                <div>
                  <strong>{selectedEvent?.title}</strong>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    {selectedEvent && format(parseISO(selectedEvent.date), 'MMMM d, yyyy')} at {selectedEvent?.time} ({selectedEvent?.duration || 3} hours)
                  </p>
                  <p style={{ fontSize: '12px', color: 'var(--accent-color)', fontWeight: '600', marginTop: '4px' }}>
                    Admission: {selectedEvent?.price > 0 ? `$${selectedEvent?.price}` : 'Free'}
                  </p>
                </div>
              </div>

              <div className="input-group">
                <label>Attendee Name</label>
                <input
                  id="book-name"
                  type="text"
                  required
                  className="input-field"
                  placeholder="Your Full Name"
                  value={bookData.name}
                  onChange={e => setBookData({ ...bookData, name: e.target.value })}
                />
              </div>

              <div className="input-group">
                <label>Email Address</label>
                <input
                  id="book-email"
                  type="email"
                  required
                  className="input-field"
                  placeholder="name@example.com"
                  value={bookData.email}
                  onChange={e => setBookData({ ...bookData, email: e.target.value })}
                />
              </div>

              <div className="input-group">
                <label>Mobile Number <span className="optional">(for Twilio alerts)</span></label>
                <input
                  id="book-phone"
                  type="tel"
                  className="input-field"
                  placeholder="+919876543210"
                  value={bookData.phone}
                  onChange={e => setBookData({ ...bookData, phone: e.target.value })}
                />
              </div>

              <div className="input-group">
                <label>Attendee Notes</label>
                <textarea
                  id="book-notes"
                  className="input-field scrollable"
                  rows="2"
                  placeholder="Custom seating requests or remarks..."
                  value={bookData.notes}
                  onChange={e => setBookData({ ...bookData, notes: e.target.value })}
                />
              </div>

              <div className="form-actions" style={{ marginTop: '16px' }}>
                <button type="button" className="btn btn-outline" onClick={() => { setShowBookModal(false); resetBookForm(); }}>Cancel</button>
                <button type="submit" className="btn btn-primary">Book Now</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
