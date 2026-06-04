import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useEventContext } from '../context/EventContext';
import { Activity, Calendar, MapPin, CheckCircle, Clock, ShieldAlert, Compass, ChevronRight } from 'lucide-react';
import './TrackEvents.css';

export default function TrackEvents() {
  const { user } = useAuth();
  const { events, bookings } = useEventContext();
  const [selectedEventId, setSelectedEventId] = useState(null);

  // Get active bookings for this client and events assigned to them
  const clientBookings = bookings.filter(b => b.userId === user?.id || b.userEmail === user?.email);
  const clientEvents = events.filter(e => e.clientId === user?.id || clientBookings.some(b => b.eventId === e.id));

  // Determine stage details
  const getStageDetails = (stage) => {
    switch (stage) {
      case 'Planning Stage':
        return { percent: 10, color: '#f5a623', description: 'Brainstorming, structural agendas, layouts, and coordinator team setup.' };
      case 'Venue Confirmed':
        return { percent: 35, color: '#66fcf1', description: 'Security fee cleared, official venue permissions secured, and calendar slot locked.' };
      case 'Ticket Sales Started':
        return { percent: 55, color: '#177ddc', description: 'Early-bird tickets released online, marketing campaign active, public listings published.' };
      case 'Setup in Progress':
        return { percent: 75, color: '#9f33ff', description: 'Acoustic soundchecks, stage production, interior decor, and safety checks underway.' };
      case 'Event Live':
        return { percent: 90, color: '#45f3ff', description: 'Doors open! Live execution and crowd-management are actively managed by staff.' };
      case 'Event Completed':
        return { percent: 100, color: '#2ecc71', description: 'Event completed successfully. Feedback analysis and wrap-up activities finished!' };
      default:
        return { percent: 10, color: '#66fcf1', description: 'Coordination and preparation underway.' };
    }
  };

  const activeEvent = selectedEventId 
    ? clientEvents.find(e => e.id === selectedEventId) 
    : clientEvents[0];

  const stages = [
    'Planning Stage',
    'Venue Confirmed',
    'Ticket Sales Started',
    'Setup in Progress',
    'Event Live',
    'Event Completed'
  ];

  const currentStageIndex = activeEvent ? stages.indexOf(activeEvent.progressStage || 'Planning Stage') : 0;

  return (
    <div className="track-container animate-fade-in">
      <div className="track-header">
        <div>
          <h1>Live Event Tracker</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>
            Monitor real-time progress, staging updates, and logs from our administrative teams.
          </p>
        </div>
      </div>

      {clientEvents.length === 0 ? (
        <div className="glass-panel empty-tracker" style={{ padding: '60px', textAlign: 'center', marginTop: '30px' }}>
          <Activity size={48} color="var(--accent-color)" style={{ marginBottom: '20px', opacity: 0.7 }} />
          <h3>No Active Tracked Events</h3>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px', maxWidth: '450px', marginInline: 'auto' }}>
            You haven't booked or registered for any events yet. Once you make a reservation, you can monitor preparation progress here.
          </p>
        </div>
      ) : (
        <div className="tracker-layout-grid">
          {/* Events Selector Column */}
          <div className="glass-panel selector-sidebar">
            <h3 style={{ marginBottom: '16px' }}>My Booked Events</h3>
            <div className="tracker-event-list">
              {clientEvents.map(evt => {
                const isActive = activeEvent?.id === evt.id;
                const details = getStageDetails(evt.progressStage || 'Planning Stage');
                return (
                  <div 
                    key={evt.id} 
                    className={`tracker-event-card ${isActive ? 'active' : ''}`}
                    onClick={() => setSelectedEventId(evt.id)}
                  >
                    <div style={{ flex: 1 }}>
                      <strong>{evt.title}</strong>
                      <div className="tracker-card-meta">
                        <span><Calendar size={12} /> {evt.date}</span>
                        <span><MapPin size={12} /> {evt.location}</span>
                      </div>
                    </div>
                    <div className="progress-badge" style={{ borderColor: details.color, color: details.color }}>
                      {details.percent}%
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Progress Monitor Area */}
          <div className="glass-panel progress-display-card">
            {activeEvent && (
              <>
                <div className="progress-display-header">
                  <div>
                    <h2>{activeEvent.title}</h2>
                    <span className="location-badge"><MapPin size={12} /> {activeEvent.location}</span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className="date-badge"><Calendar size={13} /> {activeEvent.date} @ {activeEvent.time}</span>
                  </div>
                </div>

                {/* Progress Bar Gauge */}
                <div className="progress-gauge-wrapper">
                  <div className="progress-gauge-title">
                    <span>Preparation Stage: <strong>{activeEvent.progressStage || 'Planning Stage'}</strong></span>
                    <span>{getStageDetails(activeEvent.progressStage || 'Planning Stage').percent}% Complete</span>
                  </div>
                  <div className="progress-bar-bg">
                    <div 
                      className="progress-bar-fill" 
                      style={{ 
                        width: `${getStageDetails(activeEvent.progressStage || 'Planning Stage').percent}%`,
                        background: `linear-gradient(90deg, var(--accent-dark) 0%, ${getStageDetails(activeEvent.progressStage || 'Planning Stage').color} 100%)`
                      }}
                    />
                  </div>
                  <p className="stage-description">
                    {getStageDetails(activeEvent.progressStage || 'Planning Stage').description}
                  </p>
                </div>

                {/* Live Preparation Roadmap */}
                <h3 style={{ marginTop: '30px', marginBottom: '20px' }}>Milestone Progress Timeline</h3>
                <div className="roadmap-timeline">
                  {stages.map((stageName, idx) => {
                    const isDone = idx <= currentStageIndex;
                    const isCurrent = idx === currentStageIndex;
                    const details = getStageDetails(stageName);

                    return (
                      <div key={stageName} className={`timeline-milestone ${isDone ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}>
                        <div className="milestone-icon-wrap">
                          {isDone ? (
                            <CheckCircle size={20} color="var(--accent-color)" />
                          ) : (
                            <Clock size={20} color="var(--text-secondary)" />
                          )}
                        </div>
                        <div className="milestone-text-block">
                          <h4>
                            {stageName} 
                            {isCurrent && <span className="live-pill">LIVE NOW</span>}
                          </h4>
                          <span className="milestone-percentage">{details.percent}% Completion Milestone</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Real-time Activity Feeds */}
                <div className="activity-logs-panel">
                  <h3>Prep Team Operations Log</h3>
                  <div className="log-entries scrollable">
                    <div className="log-entry">
                      <div className="log-dot" style={{ background: '#2ecc71' }} />
                      <div className="log-content">
                        <strong>Security and Logistics Verification Complete</strong>
                        <span className="log-time">Updated 3 hours ago by operations</span>
                      </div>
                    </div>
                    <div className="log-entry">
                      <div className="log-dot" style={{ background: 'var(--accent-color)' }} />
                      <div className="log-content">
                        <strong>Venue Access Granted & Layout Finalized</strong>
                        <span className="log-time">Updated yesterday by venue coordinator</span>
                      </div>
                    </div>
                    <div className="log-entry">
                      <div className="log-dot" />
                      <div className="log-content">
                        <strong>Initial Project Planning & Agenda Created</strong>
                        <span className="log-time">Created on booking initiation</span>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
