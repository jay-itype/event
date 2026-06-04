import React, { useState } from 'react';
import { getTwilioSettings, saveTwilioSettings, sendTwilioNotification } from '../utils/twilio';
import { useNotification } from '../context/NotificationContext';
import { Sliders, Bell, MessageSquare, Phone, Lock, Eye, EyeOff, CheckCircle, Info, Sparkles, Send, Database, Download, Upload, RefreshCw, X } from 'lucide-react';
import './Settings.css';

export default function Settings() {
  const { notify } = useNotification();
  const [settings, setSettings] = useState(getTwilioSettings());
  const [showAuthToken, setShowAuthToken] = useState(false);
  const [showAccountSid, setShowAccountSid] = useState(false);
  
  // Test notification states
  const [testPhone, setTestPhone] = useState('');
  const [testing, setTesting] = useState(false);

  // MongoDB integration states
  const [mongoUri, setMongoUri] = useState('');
  const [mongoStatus, setMongoStatus] = useState('disconnected');
  const [connectingMongo, setConnectingMongo] = useState(false);
  const [syncingMongo, setSyncingMongo] = useState(false);

  // Load MongoDB status on mount
  React.useEffect(() => {
    if (window.electronAPI && window.electronAPI.getMongoStatus) {
      window.electronAPI.getMongoStatus().then(res => {
        setMongoStatus(res.status);
        setMongoUri(res.uri || '');
      }).catch(err => {
        console.error('Error fetching MongoDB status:', err);
      });
    }
  }, []);

  const handleConnectMongo = async (e) => {
    e.preventDefault();
    if (!mongoUri) {
      notify.warning('Input Required', 'Please provide a valid MongoDB Connection URI.');
      return;
    }

    setConnectingMongo(true);
    notify.info('Connecting', 'Establishing connection to MongoDB...');

    try {
      const res = await window.electronAPI.connectMongo(mongoUri);
      if (res.success) {
        setMongoStatus('connected');
        notify.success('Database Connected', 'Your application is now linked to MongoDB!');
      } else {
        setMongoStatus('disconnected');
        notify.error('Connection Failed', res.message);
      }
    } catch (err) {
      setMongoStatus('disconnected');
      notify.error('Error', err.message);
    } finally {
      setConnectingMongo(false);
    }
  };

  const handlePushToMongo = async () => {
    setSyncingMongo(true);
    notify.info('Synchronizing', 'Uploading local data to MongoDB...');

    try {
      const allData = {
        users: JSON.parse(localStorage.getItem('users') || '[]'),
        events: JSON.parse(localStorage.getItem('events') || '[]'),
        bookings: JSON.parse(localStorage.getItem('bookings') || '[]'),
        expenses: JSON.parse(localStorage.getItem('expenses') || '[]'),
        billingRequests: JSON.parse(localStorage.getItem('billingRequests') || '[]'),
        venues: JSON.parse(localStorage.getItem('venues') || '[]'),
        requests: JSON.parse(localStorage.getItem('requests') || '[]')
      };

      const res = await window.electronAPI.syncMongoData(allData);
      if (res.success) {
        notify.success('Sync Complete', 'All local data pushed successfully to MongoDB!');
      } else {
        notify.error('Sync Failed', 'Could not sync data to MongoDB.');
      }
    } catch (err) {
      notify.error('Sync Error', err.message);
    } finally {
      setSyncingMongo(false);
    }
  };

  const handlePullFromMongo = async () => {
    if (!window.confirm('WARNING: Pulling data will overwrite your local storage records with the data from MongoDB. Do you want to proceed?')) {
      return;
    }

    setSyncingMongo(true);
    notify.info('Synchronizing', 'Downloading data from MongoDB...');

    try {
      const collections = ['users', 'events', 'bookings', 'expenses', 'billingRequests', 'venues', 'requests'];
      for (const col of collections) {
        const data = await window.electronAPI.loadMongoData(col);
        if (data && data.length > 0) {
          localStorage.setItem(col, JSON.stringify(data));
        }
      }

      notify.success('Sync Complete', 'Database records loaded from MongoDB and restored locally!');
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err) {
      notify.error('Sync Error', err.message);
    } finally {
      setSyncingMongo(false);
    }
  };

  const handleExportDatabase = () => {
    const database = {
      users: JSON.parse(localStorage.getItem('users') || '[]'),
      events: JSON.parse(localStorage.getItem('events') || '[]'),
      bookings: JSON.parse(localStorage.getItem('bookings') || '[]'),
      expenses: JSON.parse(localStorage.getItem('expenses') || '[]'),
      billingRequests: JSON.parse(localStorage.getItem('billingRequests') || '[]'),
      venues: JSON.parse(localStorage.getItem('venues') || '[]'),
      twilioSettings: JSON.parse(localStorage.getItem('twilioSettings') || '{}')
    };

    const blob = new Blob([JSON.stringify(database, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `evntify_backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    notify.success('Database Exported', 'Your full workspace backup has been downloaded!');
  };

  const handleImportDatabase = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        if (!data.users || !data.events || !data.bookings) {
          notify.error('Invalid Format', 'This file is not a valid Evntify database backup.');
          return;
        }

        if (data.users) localStorage.setItem('users', JSON.stringify(data.users));
        if (data.events) localStorage.setItem('events', JSON.stringify(data.events));
        if (data.bookings) localStorage.setItem('bookings', JSON.stringify(data.bookings));
        if (data.expenses) localStorage.setItem('expenses', JSON.stringify(data.expenses));
        if (data.billingRequests) localStorage.setItem('billingRequests', JSON.stringify(data.billingRequests));
        if (data.venues) localStorage.setItem('venues', JSON.stringify(data.venues));
        if (data.twilioSettings) localStorage.setItem('twilioSettings', JSON.stringify(data.twilioSettings));

        notify.success('Database Restored', 'Database backup imported! Reloading...');
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } catch (err) {
        notify.error('Restoration Failed', 'An error occurred while parsing the JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const handleResetDatabase = () => {
    if (window.confirm('WIPE DATABASE WARNING: This will completely wipe all custom schedules, tickets, transactions, and custom staff members. The application will be restored to original factory defaults. Do you want to proceed?')) {
      localStorage.clear();
      notify.success('Factory Reset Complete', 'Database cleaned. Rebooting application...');
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    }
  };

  const [showDbExplorer, setShowDbExplorer] = useState(false);
  const [explorerTab, setExplorerTab] = useState('users');

  const getExplorerData = () => {
    switch (explorerTab) {
      case 'users': return JSON.parse(localStorage.getItem('users') || '[]');
      case 'events': return JSON.parse(localStorage.getItem('events') || '[]');
      case 'bookings': return JSON.parse(localStorage.getItem('bookings') || '[]');
      case 'expenses': return JSON.parse(localStorage.getItem('expenses') || '[]');
      case 'billingRequests': return JSON.parse(localStorage.getItem('billingRequests') || '[]');
      case 'venues': return JSON.parse(localStorage.getItem('venues') || '[]');
      default: return [];
    }
  };

  const handleCopyExplorerData = () => {
    const data = getExplorerData();
    navigator.clipboard.writeText(JSON.stringify(data, null, 2));
    notify.success('Copied!', 'Database tab JSON copied to clipboard.');
  };

  const handleToggle = (e) => {
    setSettings(prev => ({ ...prev, enabled: e.target.checked }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSettings(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    saveTwilioSettings(settings);
    notify.success('Settings Saved', 'Twilio configuration updated successfully.');
  };

  const handleTestNotification = async (e) => {
    e.preventDefault();
    if (!testPhone) {
      notify.warning('Input Required', 'Please enter a valid phone number to test.');
      return;
    }
    
    setTesting(true);
    notify.info('Sending Test', 'Contacting Twilio servers...');

    const result = await sendTwilioNotification(testPhone, {
      name: 'Test Attendee',
      eventTitle: 'Demo Tech Event',
      eventDate: 'June 30, 2026',
      eventTime: '10:00 AM'
    });

    setTesting(false);

    if (result.success) {
      notify.success('Test Successful!', result.message);
    } else {
      notify.error('Test Failed', result.message);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="section-header" style={{ marginBottom: '32px' }}>
        <div>
          <h1>Settings</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>Configure your system preferences, WhatsApp, and SMS notifications.</p>
        </div>
      </div>

      <div className="settings-grid">
        <div className="settings-main-column">
          <form onSubmit={handleSave}>
            {/* Notification General Config */}
            <div className="glass-panel settings-card">
              <div className="settings-card-header">
                <Bell size={20} color="var(--accent-color)" />
                <div>
                  <h3>Twilio Notifications</h3>
                  <p>Deliver event registries directly to users' phones.</p>
                </div>
                <div className="toggle-switch-wrapper">
                  <input
                    type="checkbox"
                    id="notif-enabled"
                    className="toggle-switch-checkbox"
                    checked={settings.enabled}
                    onChange={handleToggle}
                  />
                  <label className="toggle-switch-label" htmlFor="notif-enabled"></label>
                </div>
              </div>

              {settings.enabled && (
                <div className="settings-body animate-fade-in" style={{ marginTop: '20px' }}>
                  <div className="input-group">
                    <label><MessageSquare size={14} /> Notification Method</label>
                    <div className="radio-group">
                      <label className={`radio-label ${settings.mode === 'whatsapp' ? 'active' : ''}`}>
                        <input
                          type="radio"
                          name="mode"
                          value="whatsapp"
                          checked={settings.mode === 'whatsapp'}
                          onChange={handleChange}
                        />
                        💬 WhatsApp (Twilio API)
                      </label>
                      <label className={`radio-label ${settings.mode === 'sms' ? 'active' : ''}`}>
                        <input
                          type="radio"
                          name="mode"
                          value="sms"
                          checked={settings.mode === 'sms'}
                          onChange={handleChange}
                        />
                        📱 SMS (Classic Twilio)
                      </label>
                    </div>
                  </div>

                  {/* Twilio Credentials */}
                  <h4 className="settings-subsection-title">Twilio Credentials</h4>
                  
                  <div className="input-group">
                    <label>Account SID</label>
                    <div className="input-icon-wrap">
                      <Lock size={15} className="input-icon" />
                      <input
                        id="settings-sid"
                        type={showAccountSid ? 'text' : 'password'}
                        name="accountSid"
                        className="input-field input-with-icon input-with-icon-right"
                        placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                        value={settings.accountSid}
                        onChange={handleChange}
                        required={settings.enabled}
                      />
                      <button
                        type="button"
                        className="input-icon-right"
                        onClick={() => setShowAccountSid(!showAccountSid)}
                      >
                        {showAccountSid ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  <div className="input-group">
                    <label>Auth Token</label>
                    <div className="input-icon-wrap">
                      <Lock size={15} className="input-icon" />
                      <input
                        id="settings-token"
                        type={showAuthToken ? 'text' : 'password'}
                        name="authToken"
                        className="input-field input-with-icon input-with-icon-right"
                        placeholder="Your Twilio Secret Auth Token"
                        value={settings.authToken}
                        onChange={handleChange}
                        required={settings.enabled}
                      />
                      <button
                        type="button"
                        className="input-icon-right"
                        onClick={() => setShowAuthToken(!showAuthToken)}
                      >
                        {showAuthToken ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  <div className="input-group">
                    <label>Twilio Sender Number</label>
                    <div className="input-icon-wrap">
                      <Phone size={15} className="input-icon" />
                      <input
                        id="settings-sender"
                        type="text"
                        name="senderNumber"
                        className="input-field input-with-icon"
                        placeholder={settings.mode === 'whatsapp' ? 'whatsapp:+14155238886' : '+15017122661'}
                        value={settings.senderNumber}
                        onChange={handleChange}
                        required={settings.enabled}
                      />
                    </div>
                    <span className="input-hint">
                      {settings.mode === 'whatsapp' 
                        ? 'Include prefix "whatsapp:" followed by your Twilio sandbox/approved number.' 
                        : 'Use your standard purchased Twilio phone number with E.164 country code.'}
                    </span>
                  </div>

                  {/* Templates */}
                  <h4 className="settings-subsection-title">Custom Message Template</h4>
                  <div className="input-group">
                    <label>Template Message</label>
                    <textarea
                      id="settings-template"
                      name="template"
                      className="input-field scrollable"
                      rows="3"
                      value={settings.template}
                      onChange={handleChange}
                      required={settings.enabled}
                    />
                    <div className="template-placeholders">
                      <span>Variables available:</span>
                      <span className="placeholder-tag" title="Attendee Full Name">{'{name}'}</span>
                      <span className="placeholder-tag" title="Event Name">{'{event}'}</span>
                      <span className="placeholder-tag" title="Date of Event">{'{date}'}</span>
                      <span className="placeholder-tag" title="Start Time">{'{time}'}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="settings-footer">
                <button type="submit" className="btn btn-primary" id="save-settings-btn">
                  <CheckCircle size={16} /> Save Settings
                </button>
              </div>
            </div>
          </form>

          <div className="glass-panel settings-card" style={{ marginTop: '24px' }}>
            <div className="settings-card-header">
              <Database size={20} color="var(--accent-color)" />
              <div>
                <h3>Database Backup & Reset</h3>
                <p>Export your full workspace, restore backups, or reset the app database.</p>
              </div>
            </div>

            <div className="settings-body" style={{ marginTop: '24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
                
                {/* Export Button */}
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={handleExportDatabase}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '16px', cursor: 'pointer' }}
                >
                  <Download size={18} />
                  <div style={{ textAlign: 'left' }}>
                    <strong style={{ display: 'block', fontSize: '13px' }}>Backup Database</strong>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', marginTop: '2px', fontWeight: 'normal' }}>
                      Download .json file
                    </span>
                  </div>
                </button>

                {/* Import Button */}
                <label
                  className="btn btn-outline clickable"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '16px', borderStyle: 'dashed', cursor: 'pointer' }}
                >
                  <Upload size={18} />
                  <div style={{ textAlign: 'left' }}>
                    <strong style={{ display: 'block', fontSize: '13px' }}>Restore Database</strong>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', marginTop: '2px', fontWeight: 'normal' }}>
                      Upload JSON backup
                    </span>
                  </div>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleImportDatabase}
                    style={{ display: 'none' }}
                  />
                </label>

                {/* Explorer Button */}
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowDbExplorer(true)}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '16px', cursor: 'pointer' }}
                >
                  <Eye size={18} />
                  <div style={{ textAlign: 'left' }}>
                    <strong style={{ display: 'block', fontSize: '13px' }}>Explore Database</strong>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'block', marginTop: '2px', fontWeight: 'normal' }}>
                      Review live records
                    </span>
                  </div>
                </button>
                
              </div>

              {/* Dangerous Area */}
              <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '24px', paddingTop: '20px' }}>
                <h4 style={{ color: 'var(--danger)', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                  Danger Zone
                </h4>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', flex: 1 }}>
                    Wipe all user accounts, event schedules, rosters, billing requests, and expenses. The application will reboot with original factory defaults.
                  </p>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={handleResetDatabase}
                    style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
                  >
                    <RefreshCw size={14} /> Clear Database
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* MongoDB Connection Card */}
          <div className="glass-panel settings-card" style={{ marginTop: '24px' }}>
            <div className="settings-card-header">
              <Database size={20} color="var(--accent-color)" />
              <div>
                <h3>MongoDB Database Sync</h3>
                <p>Link your desktop application to a MongoDB database for live records persistence.</p>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span className={`status-badge ${mongoStatus === 'connected' ? 'active' : ''}`} style={{
                  fontSize: '11px',
                  padding: '4px 8px',
                  borderRadius: '12px',
                  fontWeight: '600',
                  textTransform: 'uppercase',
                  background: mongoStatus === 'connected' ? 'rgba(0, 230, 118, 0.15)' : 'rgba(255, 23, 68, 0.15)',
                  color: mongoStatus === 'connected' ? '#00e676' : '#ff1744'
                }}>
                  {mongoStatus}
                </span>
              </div>
            </div>

            <div className="settings-body" style={{ marginTop: '24px' }}>
              <form onSubmit={handleConnectMongo} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="input-group">
                  <label>MongoDB Connection URI</label>
                  <div className="input-icon-wrap">
                    <Database size={15} className="input-icon" />
                    <input
                      type="text"
                      className="input-field input-with-icon"
                      placeholder="mongodb+srv://username:password@cluster.mongodb.net/evntify"
                      value={mongoUri}
                      onChange={(e) => setMongoUri(e.target.value)}
                    />
                  </div>
                  <span className="input-hint">Specify a local instance (e.g. mongodb://localhost:27017/evntify) or MongoDB Atlas URI.</span>
                </div>

                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={connectingMongo}
                    style={{ flex: '1', minWidth: '150px' }}
                  >
                    {connectingMongo ? 'Connecting...' : mongoStatus === 'connected' ? 'Reconnect Database' : 'Connect MongoDB'}
                  </button>

                  {mongoStatus === 'connected' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={handlePushToMongo}
                        disabled={syncingMongo}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                      >
                        <Upload size={14} /> {syncingMongo ? 'Syncing...' : 'Push Local to DB'}
                      </button>

                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={handlePullFromMongo}
                        disabled={syncingMongo}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                      >
                        <Download size={14} /> {syncingMongo ? 'Syncing...' : 'Pull DB to Local'}
                      </button>
                    </>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Side Panel - Testing */}
        <div className="settings-side-column">
          <div className="glass-panel settings-card">
            <h3>Test Twilio Gateway</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '6px', marginBottom: '20px' }}>
              Ensure your configuration is correct by dispatching a test message.
            </p>

            <form onSubmit={handleTestNotification}>
              <div className="input-group">
                <label>Recipient Phone Number</label>
                <div className="input-icon-wrap">
                  <Phone size={15} className="input-icon" />
                  <input
                    id="settings-test-phone"
                    type="text"
                    className="input-field input-with-icon"
                    placeholder="+91 98765 43210"
                    value={testPhone}
                    onChange={e => setTestPhone(e.target.value)}
                    disabled={!settings.enabled}
                  />
                </div>
                <span className="input-hint">Include country code prefix (e.g. +91)</span>
              </div>

              <button
                id="test-send-btn"
                type="submit"
                className="btn btn-outline"
                style={{ width: '100%', marginTop: '8px' }}
                disabled={!settings.enabled || testing}
              >
                <Send size={15} /> {testing ? 'Sending...' : 'Send Test Message'}
              </button>
            </form>

            <div className="sandbox-hint glass-panel" style={{ marginTop: '24px' }}>
              <Sparkles size={16} color="var(--accent-color)" />
              <div>
                <strong>Sandbox Notice</strong>
                <p style={{ fontSize: '11px', marginTop: '4px', lineHeight: '1.4' }}>
                  If testing Twilio sandbox, remember the recipient number must join your Sandbox channel first (e.g. send "join [sandbox-word]" to your sender).
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live Database Explorer Modal */}
      {showDbExplorer && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content animate-fade-in" style={{ maxWidth: '850px', width: '95%', display: 'flex', flexDirection: 'column', height: '80vh', padding: '24px' }}>
            <div className="modal-header" style={{ marginBottom: '20px', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Database size={22} color="var(--accent-color)" />
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: '700' }}>Live Database Explorer</h2>
                  <p style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>Review, inspect, and copy live active records in the browser runtime.</p>
                </div>
              </div>
              <button className="close-btn" onClick={() => setShowDbExplorer(false)}>
                <X size={22} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ display: 'flex', gap: '20px', flex: 1, minHeight: 0, overflow: 'hidden' }}>
              
              {/* Tabs Side Menu */}
              <div style={{ width: '180px', display: 'flex', flexDirection: 'column', gap: '6px', flexShrink: 0 }}>
                {[
                  { id: 'users', label: '👥 User Accounts' },
                  { id: 'events', label: '📅 Event Catalog' },
                  { id: 'bookings', label: '🎫 Ticket Bookings' },
                  { id: 'expenses', label: '💸 Finance Expenses' },
                  { id: 'billingRequests', label: '🧾 Client Invoices' },
                  { id: 'venues', label: '🏢 Venue Directory' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setExplorerTab(tab.id)}
                    style={{
                      background: explorerTab === tab.id ? 'rgba(102, 252, 241, 0.08)' : 'transparent',
                      border: explorerTab === tab.id ? '1px solid var(--accent-color)' : '1px solid var(--border-color)',
                      color: explorerTab === tab.id ? 'var(--accent-color)' : 'var(--text-secondary)',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      fontSize: '12.5px',
                      fontWeight: '600',
                      textAlign: 'left',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      width: '100%'
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Data Content Viewer */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'rgba(0, 0, 0, 0.3)', border: '1px solid var(--border-color)', borderRadius: '10px', overflow: 'hidden' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px', background: 'rgba(0,0,0,0.2)', borderBottom: '1px solid var(--border-color)', flexShrink: 0 }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Active Records: {getExplorerData().length} items
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={handleCopyExplorerData}
                    style={{ padding: '6px 12px', fontSize: '11px', borderRadius: '6px' }}
                  >
                    Copy JSON
                  </button>
                </div>
                
                <div className="scrollable" style={{ flex: 1, padding: '16px', overflowY: 'auto' }}>
                  {getExplorerData().length === 0 ? (
                    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
                      <Database size={32} style={{ opacity: 0.3, marginBottom: '8px' }} />
                      <span style={{ fontSize: '12px' }}>This database collection is currently empty.</span>
                    </div>
                  ) : (
                    <pre style={{ margin: 0, fontSize: '12px', fontFamily: 'monospace', color: '#66fcf1', whiteSpace: 'pre-wrap' }}>
                      {JSON.stringify(getExplorerData(), null, 2)}
                    </pre>
                  )}
                </div>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
