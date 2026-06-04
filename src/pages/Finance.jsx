import React, { useState } from 'react';
import { useEventContext } from '../context/EventContext';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { DollarSign, TrendingUp, ShoppingBag, PieChart, Plus, Trash2, ArrowUpRight, CreditCard, Send } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import './Finance.css';

export default function Finance() {
  const { events, bookings, expenses, addExpense, removeExpense, billingRequests, requestPayment } = useEventContext();
  const { user, users } = useAuth();
  const { notify } = useNotification();

  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id || '');
  const [expenseForm, setExpenseForm] = useState({
    name: '',
    amount: '',
    category: 'Production'
  });

  // Client billing request form state
  const [billEventId, setBillEventId] = useState(events[0]?.id || '');
  const [billClientEmail, setBillClientEmail] = useState('');
  const [billAmount, setBillAmount] = useState('');

  // Calculate totals
  const totalTicketSalesCount = bookings.length;

  // Total Revenue = bookings * event ticket price
  const totalRevenue = bookings.reduce((sum, b) => {
    const event = events.find(e => e.id === b.eventId);
    return sum + (event ? parseFloat(event.price || 0) : 0);
  }, 0);

  // Roles checking
  const isSuperAdmin = user?.role === 'super_admin';
  const staffMembers = users ? users.filter(u => !['client', 'user'].includes(u.role)) : [];
  const totalSalaries = staffMembers.reduce((sum, s) => sum + parseFloat(s.salary || 3000), 0);

  // Total Expenses
  const eventExpensesOnly = expenses.reduce((sum, ex) => sum + parseFloat(ex.amount || 0), 0);
  const totalExpenses = isSuperAdmin ? (eventExpensesOnly + totalSalaries) : eventExpensesOnly;

  // Net Profit
  const netProfit = totalRevenue - totalExpenses;

  // Event earnings calculation
  const getEventRevenues = (eventId) => {
    const eventBookings = bookings.filter(b => b.eventId === eventId);
    const event = events.find(e => e.id === eventId);
    return eventBookings.length * (event ? parseFloat(event.price || 0) : 0);
  };

  const getEventExpenses = (eventId) => {
    return expenses.filter(ex => ex.eventId === eventId).reduce((sum, ex) => sum + parseFloat(ex.amount || 0), 0);
  };

  // Handle new expense
  const handleExpenseSubmit = (e) => {
    e.preventDefault();
    if (!selectedEventId) return;

    addExpense({
      eventId: selectedEventId,
      name: expenseForm.name,
      amount: expenseForm.amount,
      category: expenseForm.category
    });

    setExpenseForm({ name: '', amount: '', category: 'Production' });
    notify.success('Expense Logged', 'Operational expense has been registered successfully.');
  };

  // Handle billing payment request submit
  const handleBillingSubmit = (e) => {
    e.preventDefault();
    if (!billEventId || !billClientEmail || !billAmount) return;

    const requestedByRole = user?.role === 'super_admin' ? 'super_admin' : 'event_manager';
    const requestedByName = user?.name || 'Administrative Desk';

    const res = requestPayment({
      eventId: billEventId,
      clientEmail: billClientEmail,
      amount: parseFloat(billAmount),
      requestedByRole,
      requestedByName
    });

    if (res.success) {
      notify.success('Billing Requested', `Sent payment request of $${parseFloat(billAmount).toLocaleString()} to ${billClientEmail}.`);
      setBillClientEmail('');
      setBillAmount('');
    } else {
      notify.error('Request Failed', 'Could not create billing request.');
    }
  };

  // Allow Super Admins, Finance Managers, and Event Managers to manage billing/finance
  const isAuthorized = ['super_admin', 'finance_manager', 'event_manager'].includes(user?.role);

  if (!isAuthorized) {
    return (
      <div className="glass-panel error-panel animate-fade-in" style={{ padding: '40px', textAlign: 'center', marginTop: '40px' }}>
        <PieChart size={48} color="var(--danger)" style={{ marginBottom: '16px' }} />
        <h2>Access Denied</h2>
        <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>
          You do not have the required permissions to view the Financial Overview dashboard. Please contact your administrator.
        </p>
      </div>
    );
  }

  return (
    <div className="finance-container animate-fade-in">
      <div className="finance-header-row">
        <div>
          <h1>Financial Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>Track event revenues, ticket earnings, operational expenses, and profit margins.</p>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="finance-kpi-grid">
        <div className="glass-panel kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'rgba(102,252,241,0.1)', color: 'var(--accent-color)' }}>
            <DollarSign size={22} />
          </div>
          <div className="kpi-data">
            <span className="kpi-title">Total Revenue</span>
            <h3>${totalRevenue.toLocaleString()}</h3>
            <span className="kpi-trend positive"><ArrowUpRight size={14} /> Live Earnings</span>
          </div>
        </div>

        <div className="glass-panel kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'rgba(255, 110, 110, 0.1)', color: 'var(--danger)' }}>
            <TrendingUp size={22} />
          </div>
          <div className="kpi-data">
            <span className="kpi-title">Total Expenses</span>
            <h3>${totalExpenses.toLocaleString()}</h3>
            <span className="kpi-trend negative">Venue fees & Operations</span>
          </div>
        </div>

        <div className="glass-panel kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'rgba(102, 252, 241, 0.15)', color: 'var(--accent-color)' }}>
            <PieChart size={22} />
          </div>
          <div className="kpi-data">
            <span className="kpi-title">Net Profit</span>
            <h3 style={{ color: netProfit >= 0 ? 'var(--accent-color)' : 'var(--danger)' }}>
              ${netProfit.toLocaleString()}
            </h3>
            <span className={`kpi-trend ${netProfit >= 0 ? 'positive' : 'negative'}`}>
              {totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) : 0}% Margin
            </span>
          </div>
        </div>

        <div className="glass-panel kpi-card">
          <div className="kpi-icon-wrap" style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }}>
            <ShoppingBag size={22} />
          </div>
          <div className="kpi-data">
            <span className="kpi-title">Ticket Sales</span>
            <h3>{totalTicketSalesCount}</h3>
            <span className="kpi-trend positive">Paid Admissions</span>
          </div>
        </div>
      </div>

      <div className="finance-details-grid">
        {/* Event-wise breakdown ledger */}
        <div className="glass-panel event-ledger-card">
          <div className="card-header">
            <h3>Event Profitability Matrix</h3>
          </div>
          <div className="ledger-table-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Event Details</th>
                  <th>Ticket Price</th>
                  <th>Bookings</th>
                  <th>Revenue</th>
                  <th>Expenses</th>
                  <th>Net Income</th>
                </tr>
              </thead>
              <tbody>
                {events.map(event => {
                  const rev = getEventRevenues(event.id);
                  const exp = getEventExpenses(event.id);
                  const net = rev - exp;
                  const eventBookings = bookings.filter(b => b.eventId === event.id);

                  return (
                    <tr key={event.id}>
                      <td>
                        <strong style={{ color: 'var(--text-primary)' }}>{event.title}</strong>
                        <div className="event-sub-meta">{event.category} • {event.location}</div>
                      </td>
                      <td>${event.price}</td>
                      <td>{eventBookings.length} seats</td>
                      <td style={{ color: 'var(--accent-color)', fontWeight: '600' }}>${rev.toLocaleString()}</td>
                      <td style={{ color: 'rgba(255,255,255,0.6)' }}>${exp.toLocaleString()}</td>
                      <td style={{ color: net >= 0 ? 'var(--accent-color)' : 'var(--danger)', fontWeight: '700' }}>
                        ${net.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Expenses tracking logger */}
        <div className="glass-panel expense-logger-card">
          <div className="card-header">
            <h3>Record Operational Expense</h3>
          </div>
          <form onSubmit={handleExpenseSubmit} className="expense-form">
            <div className="input-group">
              <label>Select Event</label>
              <select
                className="input-field select-field"
                value={selectedEventId}
                onChange={e => setSelectedEventId(e.target.value)}
                required
              >
                <option value="" disabled>Choose active event...</option>
                {events.map(e => (
                  <option key={e.id} value={e.id}>{e.title}</option>
                ))}
              </select>
            </div>

            <div className="input-group">
              <label>Expense Name</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Stage Decoration, Marketing, Catering"
                value={expenseForm.name}
                onChange={e => setExpenseForm(prev => ({ ...prev, name: e.target.value }))}
                required
              />
            </div>

            <div className="input-group-row">
              <div className="input-group" style={{ flex: 1.2 }}>
                <label>Amount (USD)</label>
                <input
                  type="number"
                  className="input-field"
                  placeholder="0.00"
                  value={expenseForm.amount}
                  onChange={e => setExpenseForm(prev => ({ ...prev, amount: e.target.value }))}
                  required
                />
              </div>

              <div className="input-group" style={{ flex: 1 }}>
                <label>Category</label>
                <select
                  className="input-field select-field"
                  value={expenseForm.category}
                  onChange={e => setExpenseForm(prev => ({ ...prev, category: e.target.value }))}
                >
                  <option value="Production">Production</option>
                  <option value="Catering">Catering</option>
                  <option value="Equipment">Equipment</option>
                  <option value="Operations">Operations</option>
                  <option value="Marketing">Marketing</option>
                </select>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }}>
              <Plus size={16} /> Add Expense Log
            </button>
          </form>

          {/* Expenses list ledger */}
          <div className="logged-expenses-list scrollable">
            <h4>Recent Logs</h4>
            {expenses.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '12px', textAlign: 'center', marginTop: '12px' }}>
                No expenses logged yet.
              </p>
            ) : (
              expenses.map(ex => {
                const event = events.find(e => e.id === ex.eventId);
                return (
                  <div key={ex.id} className="expense-log-item">
                    <div style={{ flex: 1 }}>
                      <strong>{ex.name}</strong>
                      <div className="expense-log-meta">
                        {event?.title || 'Unknown Event'} • <span className="cat-tag">{ex.category}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span className="log-price">${ex.amount}</span>
                      <button
                        className="delete-log-btn"
                        onClick={() => removeExpense(ex.id)}
                        title="Delete Log"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Client Payment Requests Center */}
        <div className="glass-panel client-billing-card" style={{ gridColumn: 'span 2', marginTop: '24px', padding: '30px' }}>
          <div className="card-header" style={{ marginBottom: '20px' }}>
            <h3>Client Payment Request Console</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '4px' }}>
              Create billing invoices and track outstanding payments from verified clients.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '30px' }}>
            {/* Payment Request Form */}
            <form onSubmit={handleBillingSubmit} className="expense-form" style={{ background: 'rgba(0,0,0,0.1)', padding: '20px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.02)' }}>
              <h4 style={{ marginBottom: '16px', color: 'var(--accent-color)' }}>New Payment Request</h4>

              <div className="input-group">
                <label>Select Event</label>
                <select
                  className="input-field select-field"
                  value={billEventId}
                  onChange={e => setBillEventId(e.target.value)}
                  required
                >
                  {events.map(e => (
                    <option key={e.id} value={e.id}>{e.title}</option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label>Client Email Address</label>
                <input
                  type="email"
                  className="input-field"
                  placeholder="e.g. user@evntify.com"
                  value={billClientEmail}
                  onChange={e => setBillClientEmail(e.target.value)}
                  required
                />
              </div>

              <div className="input-group">
                <label>Billing Amount (USD)</label>
                <input
                  type="number"
                  className="input-field"
                  placeholder="0.00"
                  value={billAmount}
                  onChange={e => setBillAmount(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '16px' }}>
                <Send size={14} /> Send Payment Request
              </button>
            </form>

            {/* Sent Invoices List */}
            <div className="logged-expenses-list scrollable" style={{ maxHeight: '320px', overflowY: 'auto' }}>
              <h4 style={{ marginBottom: '12px' }}>Outstanding Dues Ledger</h4>
              {billingRequests.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)', fontSize: '12px', textAlign: 'center', marginTop: '20px' }}>
                  No payment requests dispatched yet.
                </p>
              ) : (
                billingRequests.map(bill => {
                  const event = events.find(e => e.id === bill.eventId);
                  return (
                    <div key={bill.id} className="expense-log-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', marginBottom: '8px', background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.03)', borderRadius: '8px' }}>
                      <div>
                        <strong style={{ fontSize: '13px' }}>{event?.title || 'Private Coordination'}</strong>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                          To: {bill.clientEmail} • {bill.requestedByRole === 'super_admin' ? 'Super Admin' : 'Manager'}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ display: 'block', fontSize: '14px', fontWeight: '700', color: 'var(--accent-color)' }}>
                          ${bill.amount.toLocaleString()}
                        </span>
                        <span className={`status-badge ${bill.dueStatus}`} style={{ fontSize: '9px', display: 'inline-block', marginTop: '4px' }}>
                          {bill.dueStatus}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Staff Payroll — Super Admin Only */}
      {isSuperAdmin && (
        <div className="glass-panel" style={{ marginTop: '28px', padding: '28px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: '700' }}>Staff Payroll Register</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '4px' }}>
                Confidential — visible to Super Admin only. Monthly salary expenditure.
              </p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Total Monthly Payroll</span>
              <div style={{ fontSize: '22px', fontWeight: '800', color: 'var(--accent-color)' }}>
                ${totalSalaries.toLocaleString()}
              </div>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Staff Member</th>
                  <th>Role</th>
                  <th>Phone</th>
                  <th>Joined Date</th>
                  <th style={{ textAlign: 'right' }}>Monthly Salary</th>
                </tr>
              </thead>
              <tbody>
                {staffMembers.map(s => (
                  <tr key={s.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(102,252,241,0.1)', color: 'var(--accent-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: '700', flexShrink: 0 }}>
                          {s.avatar}
                        </div>
                        <div>
                          <strong style={{ color: '#fff' }}>{s.name}</strong>
                          <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)' }}>{s.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span style={{ fontSize: '11px', background: 'rgba(102,252,241,0.05)', color: 'var(--accent-color)', padding: '3px 10px', borderRadius: '12px', border: '1px solid rgba(102,252,241,0.15)' }}>
                        {s.role?.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>{s.phone || '—'}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>{s.joinedDate || '—'}</td>
                    <td style={{ textAlign: 'right' }}>
                      <strong style={{ color: '#ffd700', fontSize: '14px' }}>${(s.salary || 3000).toLocaleString()}</strong>
                      <span style={{ display: 'block', fontSize: '10px', color: 'var(--text-secondary)' }}>/month</span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ borderTop: '2px solid rgba(102,252,241,0.15)' }}>
                  <td colSpan="4" style={{ paddingTop: '14px', fontWeight: '700', color: 'var(--text-secondary)' }}>
                    Total ({staffMembers.length} members)
                  </td>
                  <td style={{ textAlign: 'right', paddingTop: '14px' }}>
                    <strong style={{ color: 'var(--accent-color)', fontSize: '16px' }}>${totalSalaries.toLocaleString()}</strong>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
