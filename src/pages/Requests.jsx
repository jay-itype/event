import React, { useState } from 'react';
import { useEventContext } from '../context/EventContext';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { MessageSquare, Plus, CheckCircle, XCircle, Clock, Send, Eye, Filter, Info, User } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import './Requests.css';

export default function Requests() {
  const { requests: allRequests, addClientRequest, updateRequestStatus, events = [], teams = [] } = useEventContext();
  const { user } = useAuth();
  const { notify } = useNotification();

  const isClient = user?.role === 'client';
  const isAdmin = ['super_admin', 'event_manager', 'venue_manager'].includes(user?.role);
  
  const managedTeam = teams.find(t => t.managerId === user?.id);
  const isManager = user?.role === 'event_manager' && managedTeam;

  const requests = isManager 
    ? allRequests.filter(r => r.teamId === managedTeam.id || (r.eventId && events.some(e => e.id === r.eventId && e.teamId === managedTeam.id)))
    : allRequests;

  // Form state for new request (Client side)
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    type: 'Event inquiry',
    title: '',
    message: '',
    eventId: ''
  });

  // Action state for resolving request (Admin side)
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showResponseModal, setShowResponseModal] = useState(false);
  const [adminResponse, setAdminResponse] = useState('');
  const [resolveAction, setResolveAction] = useState('approved'); // approved or rejected

  // Filter state
  const [statusFilter, setStatusFilter] = useState('All');

  // Handle client request submission
  const handleSubmitRequest = (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.message.trim()) return;

    const selectedEvent = events.find(ev => ev.id === formData.eventId);
    const teamId = selectedEvent?.teamId || '';

    const res = addClientRequest({
      userId: user?.id || 'client-id',
      userName: user?.name || 'Client',
      type: formData.type,
      title: formData.title,
      message: formData.message,
      eventId: formData.eventId || '',
      teamId: teamId
    });

    if (res.success) {
      notify.success('Request Submitted! ✉️', 'Your request has been dispatched to administrators.');
      setFormData({ type: 'Event inquiry', title: '', message: '', eventId: '' });
      setShowForm(false);
    } else {
      notify.error('Submission Failed', 'Something went wrong while logging your request.');
    }
  };

  // Handle admin response submission
  const handleResolveSubmit = (e) => {
    e.preventDefault();
    if (!selectedRequest) return;

    const res = updateRequestStatus(selectedRequest.id, resolveAction, adminResponse);
    if (res.success) {
      notify.success(
        resolveAction === 'approved' ? 'Request Approved! Check' : 'Request Rejected',
        `Client request has been updated to "${resolveAction}".`
      );
      setShowResponseModal(false);
      setSelectedRequest(null);
      setAdminResponse('');
    }
  };

  // Filter requests
  const myRequests = requests.filter(r => {
    const matchesUser = isClient ? r.userId === user?.id : true;
    const matchesStatus = statusFilter === 'All' || r.status === statusFilter.toLowerCase();
    return matchesUser && matchesStatus;
  });

  const getStatusIcon = (status) => {
    switch (status) {
      case 'approved': return <CheckCircle size={16} className="text-success" />;
      case 'rejected': return <XCircle size={16} className="text-danger" />;
      default: return <Clock size={16} className="text-warning" />;
    }
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'approved': return 'status-approved';
      case 'rejected': return 'status-rejected';
      default: return 'status-pending';
    }
  };

  return (
    <div className="requests-container animate-fade-in">
      {/* Header */}
      <div className="requests-header-row">
        <div>
          <h1>Client Request System</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>
            {isClient
              ? 'Submit custom event requests, venue booking inquiries, and track ticket adjustments.'
              : 'Review, answer, approve or reject client inquiries and reservation requests.'}
          </p>
        </div>
        {isClient && (
          <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
            <Plus size={18} /> {showForm ? 'View My Logs' : 'New Support Request'}
          </button>
        )}
      </div>

      {/* Main Panel grid */}
      <div className="requests-main-grid">
        {/* Left pane: Requests list & filters */}
        <div className="requests-list-section glass-panel">
          <div className="section-header-row">
            <h3>{isClient ? 'My Support Requests' : 'Incoming Inquiries & Requests'}</h3>
            
            <div className="filter-tabs scrollable">
              {['All', 'Pending', 'Approved', 'Rejected'].map(filter => (
                <button
                  key={filter}
                  className={`filter-tab-btn ${statusFilter === filter ? 'active' : ''}`}
                  onClick={() => setStatusFilter(filter)}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          <div className="requests-scroller scrollable">
            {myRequests.length === 0 ? (
              <div className="empty-requests-view">
                <Info size={32} style={{ opacity: 0.4 }} />
                <p>No requests matching your filters were found.</p>
              </div>
            ) : (
              myRequests.map(req => (
                <div key={req.id} className={`request-item-card ${selectedRequest?.id === req.id ? 'active' : ''}`} onClick={() => setSelectedRequest(req)}>
                  <div className="item-meta">
                    <span className="type-badge">{req.type}</span>
                    <span className={`status-text-badge ${getStatusBadgeClass(req.status)}`}>
                      {getStatusIcon(req.status)} {req.status}
                    </span>
                  </div>

                  <h4>{req.title}</h4>
                  <p className="item-desc-text">{req.message}</p>

                  <div className="item-footer">
                    <span>
                      <User size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                      {req.userName}
                    </span>
                    <span>
                      {format(parseISO(req.timestamp), 'MMM d, yyyy h:mm a')}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right pane: Request details & Response portal */}
        <div className="requests-details-section">
          {showForm && isClient ? (
            <div className="glass-panel request-form-card animate-fade-in">
              <h3>Create Custom Support Ticket</h3>
              <form onSubmit={handleSubmitRequest} className="request-form">
                <div className="input-group">
                  <label>Inquiry Type</label>
                  <select
                    className="input-field select-field"
                    value={formData.type}
                    onChange={e => setFormData({ ...formData, type: e.target.value })}
                  >
                    <option value="Event inquiry">Event inquiry</option>
                    <option value="Venue booking request">Venue booking request</option>
                    <option value="Support/help request">Support/help request</option>
                    <option value="Event customization request">Event customization request</option>
                    <option value="Schedule change request">Schedule change request</option>
                  </select>
                </div>

                <div className="input-group">
                  <label>Associate with Event (Optional)</label>
                  <select
                    className="input-field select-field"
                    value={formData.eventId}
                    onChange={e => setFormData({ ...formData, eventId: e.target.value })}
                  >
                    <option value="">No Specific Event</option>
                    {events.filter(ev => ev.published).map(ev => (
                      <option key={ev.id} value={ev.id}>{ev.title}</option>
                    ))}
                  </select>
                </div>

                <div className="input-group">
                  <label>Subject Title</label>
                  <input
                    type="text"
                    required
                    className="input-field"
                    placeholder="Brief summary of your request..."
                    value={formData.title}
                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>

                <div className="input-group">
                  <label>Message Content</label>
                  <textarea
                    required
                    className="input-field scrollable"
                    rows="6"
                    placeholder="Provide details about dates, venue requests, customization plans, or general help questions..."
                    value={formData.message}
                    onChange={e => setFormData({ ...formData, message: e.target.value })}
                  />
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  <Send size={15} style={{ marginRight: '8px' }} /> Submit Support Request
                </button>
              </form>
            </div>
          ) : selectedRequest ? (
            <div className="glass-panel request-details-card animate-fade-in">
              <div className="details-header">
                <div>
                  <span className="type-badge">{selectedRequest.type}</span>
                  <h2>{selectedRequest.title}</h2>
                </div>
                <span className={`status-badge-large ${getStatusBadgeClass(selectedRequest.status)}`}>
                  {getStatusIcon(selectedRequest.status)} {selectedRequest.status.toUpperCase()}
                </span>
              </div>

              <div className="details-meta-row">
                <div>
                  <strong>Submitted by:</strong>
                  <p>{selectedRequest.userName} ({selectedRequest.userId === 'client-id' ? 'Client' : 'User'})</p>
                </div>
                <div>
                  <strong>Submitted on:</strong>
                  <p>{format(parseISO(selectedRequest.timestamp), 'MMMM d, yyyy at h:mm a')}</p>
                </div>
              </div>

              <div className="details-body">
                <strong>Request Description:</strong>
                <p className="description-content">{selectedRequest.message}</p>
              </div>

              {selectedRequest.response && (
                <div className="details-response glass-panel">
                  <strong>Official Administrator Response:</strong>
                  <p className="response-content">{selectedRequest.response}</p>
                </div>
              )}

              {isAdmin && selectedRequest.status === 'pending' && (
                <div className="details-actions">
                  <button
                    className="btn btn-primary flex-fill"
                    onClick={() => {
                      setResolveAction('approved');
                      setShowResponseModal(true);
                    }}
                  >
                    <CheckCircle size={16} /> Approve Request
                  </button>
                  <button
                    className="btn btn-danger flex-fill"
                    onClick={() => {
                      setResolveAction('rejected');
                      setShowResponseModal(true);
                    }}
                  >
                    <XCircle size={16} /> Reject Request
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="glass-panel detail-empty-view">
              <MessageSquare size={48} style={{ opacity: 0.3 }} />
              <h3>No Request Selected</h3>
              <p>Select a request from the left sidebar panel to view complete logs and admin responses.</p>
            </div>
          )}
        </div>
      </div>

      {/* ── RESPONSE RESOLVE MODAL ── */}
      {showResponseModal && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content animate-fade-in">
            <div className="modal-header">
              <h2>Provide Action Remarks</h2>
              <button className="close-btn" onClick={() => setShowResponseModal(false)}>
                <XCircle size={20} />
              </button>
            </div>
            <form onSubmit={handleResolveSubmit}>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                You are setting request <strong>"{selectedRequest?.title}"</strong> to <strong style={{ color: resolveAction === 'approved' ? 'var(--accent-color)' : 'var(--danger)' }}>{resolveAction.toUpperCase()}</strong>. Write feedback or instructions for the client.
              </p>

              <div className="input-group">
                <label>Admin Remarks / Comments</label>
                <textarea
                  required
                  className="input-field scrollable"
                  rows="4"
                  placeholder="Provide approval confirmation text or reasons for rejection..."
                  value={adminResponse}
                  onChange={e => setAdminResponse(e.target.value)}
                />
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowResponseModal(false)}>Cancel</button>
                <button type="submit" className={resolveAction === 'approved' ? 'btn btn-primary' : 'btn btn-danger'}>
                  Confirm {resolveAction === 'approved' ? 'Approval' : 'Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
