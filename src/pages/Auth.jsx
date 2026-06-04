import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { CalendarDays, Mail, Lock, User, Phone, Eye, EyeOff, Sparkles, ArrowLeft } from 'lucide-react';
import './Auth.css';

export default function AuthPage() {
  const { login, signup, forgotPassword } = useAuth();
  const { notify } = useNotification();
  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'forgot'
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
  });

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    if (mode === 'forgot') {
      const result = forgotPassword(formData.email);
      if (result.success) {
        notify.success('Recovery Dispatched ✉️', result.message);
        setMode('login');
      } else {
        notify.error('Reset Failed', result.message);
      }
    } else if (mode === 'signup') {
      if (formData.password.length < 6) {
        notify.error('Weak password', 'Password must be at least 6 characters.');
        setLoading(false);
        return;
      }
      const result = signup(formData);
      if (result.success) {
        notify.success('Welcome aboard! 🎉', `Account created for ${formData.name}.`);
      } else {
        notify.error('Signup Failed', result.message);
      }
    } else {
      const result = login(formData);
      if (!result.success) {
        notify.error('Login Failed', result.message);
      }
    }

    setLoading(false);
  };

  return (
    <div className="auth-page">
      {/* Left Panel */}
      <div className="auth-left">
        <div className="auth-brand">
          <CalendarDays size={40} color="#66fcf1" />
          <h1 className="text-gradient">Evntify</h1>
        </div>
        <div className="auth-hero-text">
          <h2>Manage Events<br />Like a Pro</h2>
          <p>Create, manage, and track your events with real-time attendee insights. Your complete event management platform.</p>
        </div>
        <div className="auth-features">
          {[
            { icon: '🗓️', text: 'Create & manage events easily' },
            { icon: '🎟️', text: 'Real-time booking tracking' },
            { icon: '📊', text: 'Dashboard with live stats' },
            { icon: '🔔', text: 'Instant booking notifications' },
          ].map((f, i) => (
            <div key={i} className="auth-feature-item">
              <span>{f.icon}</span>
              <span>{f.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right Panel */}
      <div className="auth-right">
        <div className="auth-card glass-panel animate-fade-in">
          {mode === 'forgot' && (
            <button className="back-to-login-btn" onClick={() => setMode('login')}>
              <ArrowLeft size={16} /> Back to Login
            </button>
          )}

          <div className="auth-card-header">
            <Sparkles size={22} color="#66fcf1" />
            <h2>
              {mode === 'login' && 'Welcome Back'}
              {mode === 'signup' && 'Create Account'}
              {mode === 'forgot' && 'Reset Password'}
            </h2>
            <p>
              {mode === 'login' && 'Sign in to manage your events'}
              {mode === 'signup' && 'Join Evntify today — it\'s free'}
              {mode === 'forgot' && 'Enter your email to receive recovery instructions'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            {mode === 'signup' && (
              <div className="input-group">
                <label>Full Name</label>
                <div className="input-icon-wrap">
                  <User size={16} className="input-icon" />
                  <input
                    id="auth-name"
                    type="text"
                    name="name"
                    required
                    className="input-field input-with-icon"
                    placeholder="John Doe"
                    value={formData.name}
                    onChange={handleChange}
                  />
                </div>
              </div>
            )}

            <div className="input-group">
              <label>Email Address</label>
              <div className="input-icon-wrap">
                <Mail size={16} className="input-icon" />
                <input
                  id="auth-email"
                  type="email"
                  name="email"
                  required
                  className="input-field input-with-icon"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>
            </div>

            {mode === 'signup' && (
              <div className="input-group">
                <label>Phone Number <span className="optional">(optional)</span></label>
                <div className="input-icon-wrap">
                  <Phone size={16} className="input-icon" />
                  <input
                    id="auth-phone"
                    type="tel"
                    name="phone"
                    className="input-field input-with-icon"
                    placeholder="+91 9876543210"
                    value={formData.phone}
                    onChange={handleChange}
                  />
                </div>
              </div>
            )}

            {mode !== 'forgot' && (
              <div className="input-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label>Password</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      className="link-btn text-xs no-underline"
                      style={{ fontSize: '11px', textDecoration: 'none' }}
                      onClick={() => setMode('forgot')}
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <div className="input-icon-wrap">
                  <Lock size={16} className="input-icon" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    required
                    className="input-field input-with-icon input-with-icon-right"
                    placeholder={mode === 'signup' ? 'Min. 6 characters' : 'Your password'}
                    value={formData.password}
                    onChange={handleChange}
                  />
                  <button
                    type="button"
                    className="input-icon-right"
                    onClick={() => setShowPassword(p => !p)}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            <button
              id="auth-submit"
              type="submit"
              className="btn btn-primary auth-submit"
              disabled={loading}
            >
              {loading ? 'Please wait...' : (
                <>
                  {mode === 'login' && 'Sign In'}
                  {mode === 'signup' && 'Create Account'}
                  {mode === 'forgot' && 'Send Recovery Instructions'}
                </>
              )}
            </button>
          </form>

          {mode !== 'forgot' && (
            <div className="auth-switch">
              {mode === 'login' ? (
                <p>Don't have an account?{' '}
                  <button className="link-btn" onClick={() => setMode('signup')}>Sign up free</button>
                </p>
              ) : (
                <p>Already have an account?{' '}
                  <button className="link-btn" onClick={() => setMode('login')}>Sign in</button>
                </p>
              )}
            </div>
          )}

          {mode === 'login' && (
            <div className="demo-hint glass-panel">
              <span>💡</span>
              <div>
                <strong>Quick Roles Login:</strong><br />
                • Admin: `admin@evntify.com`<br />
                • Events: `manager@evntify.com`<br />
                • Finance: `finance@evntify.com`<br />
                • Venues: `venue@evntify.com`<br />
                • Staff: `staff@evntify.com`<br />
                • Client: `user@evntify.com`<br />
                Password for all accounts is: <strong>password123</strong>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
