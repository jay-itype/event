import React from 'react';
import { useEventContext } from '../context/EventContext';
import { useAuth } from '../context/AuthContext';
import { CalendarDays, Users, TrendingUp, Sparkles, Inbox, Plus, ChevronRight, Activity, DollarSign, Landmark, ShieldAlert, BellRing } from 'lucide-react';
import { format, parseISO, subDays } from 'date-fns';
import { Link } from 'react-router-dom';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  RadialBarChart, RadialBar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import './Dashboard.css';

const COLORS = ['#66fcf1', '#e74c3c', '#f39c12', '#9b59b6', '#2ecc71', '#3498db'];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: 'rgba(11,12,16,0.95)', border: '1px solid rgba(102,252,241,0.2)', borderRadius: '8px', padding: '10px 14px' }}>
        {label && <p style={{ color: 'var(--text-secondary)', fontSize: '11px', marginBottom: '6px' }}>{label}</p>}
        {payload.map((p, i) => (
          <div key={i}>
            <p style={{ color: p.color || '#66fcf1', fontSize: '13px', fontWeight: '600', margin: 0 }}>
              {p.name}: {typeof p.value === 'number' && p.name?.toLowerCase().includes('revenue') ? `$${p.value.toLocaleString()}` : p.value}
            </p>
            {p.payload && p.payload.eventsList && p.payload.eventsList.length > 0 && (
              <div style={{ marginTop: '4px', fontSize: '11px', color: 'var(--text-secondary)' }}>
                {p.payload.eventsList.map((evName, idx) => <div key={idx}>• {evName}</div>)}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const { events: allEvents, bookings: allBookings, venues, expenses: allExpenses, billingRequests: allBillingRequests = [], requests: allRequests = [], teams = [] } = useEventContext();
  const { user, users = [] } = useAuth();

  const [revenueFilter, setRevenueFilter] = React.useState('last7days');
  const [customYearInput, setCustomYearInput] = React.useState(new Date().getFullYear().toString());

  const [selectedCategory, setSelectedCategory] = React.useState('All');
  const [selectedEventId, setSelectedEventId] = React.useState('All');
  const [eventStatusFilter, setEventStatusFilter] = React.useState('All');

  const managedTeam = teams.find(t => t.managerId === user?.id);
  const isManager = user?.role === 'event_manager' && managedTeam;

  const baseEvents = isManager ? allEvents.filter(e => e.teamId === managedTeam.id) : allEvents;
  
  let events = baseEvents;
  if (selectedCategory !== 'All') events = events.filter(e => e.category === selectedCategory);
  if (selectedEventId !== 'All') events = events.filter(e => e.id === selectedEventId);

  const bookings = (isManager ? allBookings.filter(b => baseEvents.some(e => e.id === b.eventId)) : allBookings).filter(b => events.some(e => e.id === b.eventId));
  const expenses = (isManager ? allExpenses.filter(ex => baseEvents.some(e => e.id === ex.eventId)) : allExpenses).filter(ex => events.some(e => e.id === ex.eventId));
  const billingRequests = (isManager ? allBillingRequests.filter(br => baseEvents.some(e => e.id === br.eventId)) : allBillingRequests).filter(br => events.some(e => e.id === br.eventId));
  const requests = isManager ? allRequests.filter(r => r.teamId === managedTeam.id) : allRequests;

  const categories = ['All', ...new Set(baseEvents.map(e => e.category || 'Other'))];

  const isSuperAdmin = user?.role === 'super_admin';
  const canCreate = ['super_admin', 'event_manager'].includes(user?.role);
  const showRevenue = ['super_admin', 'finance_manager'].includes(user?.role);
  const showVenues = ['super_admin', 'event_manager', 'venue_manager'].includes(user?.role);

  // KPI numbers
  const totalRevenue = bookings.reduce((sum, b) => {
    const ev = events.find(e => e.id === b.eventId);
    return sum + (ev ? parseFloat(ev.price || 0) : 0);
  }, 0);
  const totalExpenses = expenses.reduce((sum, ex) => sum + parseFloat(ex.amount || 0), 0);
  const netProfit = totalRevenue - totalExpenses;
  const staffMembers = users.filter(u => !['client', 'user'].includes(u.role));
  const totalSalaries = staffMembers.reduce((sum, s) => sum + parseFloat(s.salary || 3000), 0);
  const activeClientsCount = users.filter(u => u.role === 'client').length;
  const pendingPaymentsCount = billingRequests.filter(b => b.dueStatus === 'due').length;
  const pendingRequestsCount = requests.filter(r => r.status === 'pending').length;
  const totalCapacity = events.reduce((acc, ev) => acc + ev.capacity, 0);
  const totalSlotsBooked = events.reduce((acc, ev) => acc + ev.booked, 0);
  const occupancyRate = totalCapacity > 0 ? Math.round((totalSlotsBooked / totalCapacity) * 100) : 0;

  // Chart: Revenue filtering logic
  let revenueByDay = [];
  const now = new Date();

  if (revenueFilter === 'today') {
    const dayStr = format(now, 'yyyy-MM-dd');
    const dayRevenue = bookings
      .filter(b => b.timestamp && b.timestamp.startsWith(dayStr))
      .reduce((sum, b) => {
        const ev = events.find(e => e.id === b.eventId);
        return sum + (ev ? parseFloat(ev.price || 0) : 0);
      }, 0);
    revenueByDay = [{ day: 'Today', revenue: dayRevenue, bookings: bookings.filter(b => b.timestamp?.startsWith(dayStr)).length }];
  } else if (revenueFilter === 'last7days') {
    revenueByDay = Array.from({ length: 7 }, (_, i) => {
      const day = subDays(now, 6 - i);
      const dayStr = format(day, 'yyyy-MM-dd');
      const dayRevenue = bookings
        .filter(b => b.timestamp && b.timestamp.startsWith(dayStr))
        .reduce((sum, b) => {
          const ev = events.find(e => e.id === b.eventId);
          return sum + (ev ? parseFloat(ev.price || 0) : 0);
        }, 0);
      return { day: format(day, 'MMM d'), revenue: dayRevenue, bookings: bookings.filter(b => b.timestamp?.startsWith(dayStr)).length };
    });
  } else if (revenueFilter === 'month') {
    revenueByDay = Array.from({ length: 30 }, (_, i) => {
      const day = subDays(now, 29 - i);
      const dayStr = format(day, 'yyyy-MM-dd');
      const dayRevenue = bookings
        .filter(b => b.timestamp && b.timestamp.startsWith(dayStr))
        .reduce((sum, b) => {
          const ev = events.find(e => e.id === b.eventId);
          return sum + (ev ? parseFloat(ev.price || 0) : 0);
        }, 0);
      return { day: format(day, 'MMM d'), revenue: dayRevenue, bookings: bookings.filter(b => b.timestamp?.startsWith(dayStr)).length };
    });
  } else if (revenueFilter === 'year' || revenueFilter === 'customYear') {
    const targetYear = revenueFilter === 'year' ? now.getFullYear() : parseInt(customYearInput, 10) || now.getFullYear();
    revenueByDay = Array.from({ length: 12 }, (_, i) => {
      const monthPrefix = `${targetYear}-${String(i + 1).padStart(2, '0')}`;
      const monthRevenue = bookings
        .filter(b => b.timestamp && b.timestamp.startsWith(monthPrefix))
        .reduce((sum, b) => {
          const ev = events.find(e => e.id === b.eventId);
          return sum + (ev ? parseFloat(ev.price || 0) : 0);
        }, 0);
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return { day: monthNames[i], revenue: monthRevenue, bookings: bookings.filter(b => b.timestamp?.startsWith(monthPrefix)).length };
    });
  }

  // Filter bookings and expenses based on the selected date range
  const isDateInFilter = (dateStr) => {
    if (!dateStr) return false;
    const date = new Date(dateStr);
    const today = new Date();
    today.setHours(0,0,0,0);
    
    if (revenueFilter === 'today') {
      return format(date, 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd');
    }
    if (revenueFilter === 'last7days') {
      const sevenDaysAgo = subDays(today, 6);
      return date >= sevenDaysAgo && date <= new Date();
    }
    if (revenueFilter === 'month') {
      const thirtyDaysAgo = subDays(today, 29);
      return date >= thirtyDaysAgo && date <= new Date();
    }
    if (revenueFilter === 'year') {
      return date.getFullYear() === today.getFullYear();
    }
    if (revenueFilter === 'customYear') {
      const targetYear = parseInt(customYearInput, 10) || today.getFullYear();
      return date.getFullYear() === targetYear;
    }
    return true;
  };

  const bookingsForRevenue = bookings.filter(b => isDateInFilter(b.timestamp));
  const expensesForRevenue = expenses.filter(ex => {
    const ev = events.find(e => e.id === ex.eventId);
    return ev ? isDateInFilter(ev.date) : false;
  });

  const nowTime = new Date();
  const getEventStatus = (ev) => {
    const start = new Date(`${ev.date}T${ev.time}:00`);
    const end = new Date(start.getTime() + (ev.duration || 3) * 60 * 60 * 1000);
    if (start > nowTime) return 'Upcoming';
    if (start <= nowTime && end >= nowTime) return 'Ongoing';
    return 'Closed';
  };

  const statusFilteredEvents = events.filter(ev => {
    if (eventStatusFilter === 'All') return true;
    return getEventStatus(ev) === eventStatusFilter;
  });

  // Chart: Event category breakdown for bar chart
  const categoryMap = {};
  statusFilteredEvents.forEach(ev => {
    const cat = ev.category || 'Other';
    categoryMap[cat] = (categoryMap[cat] || 0) + 1;
  });
  const categoryData = Object.entries(categoryMap).map(([name, count]) => ({ name: name.replace(' events', ''), count }));

  // Chart: Occupancy per event (top 5)
  const occupancyData = [...events]
    .sort((a, b) => (b.booked / b.capacity) - (a.booked / a.capacity))
    .slice(0, 5)
    .map(ev => ({
      name: ev.title.length > 16 ? ev.title.substring(0, 16) + '…' : ev.title,
      fill: (ev.booked / ev.capacity) > 0.8 ? '#e74c3c' : '#66fcf1',
      occupancy: Math.round((ev.booked / ev.capacity) * 100)
    }));

  // Chart: Expense categories pie
  const expCatMap = {};
  expensesForRevenue.forEach(ex => { expCatMap[ex.category || 'Other'] = (expCatMap[ex.category || 'Other'] || 0) + parseFloat(ex.amount || 0); });
  const expensePieData = Object.entries(expCatMap).map(([name, value]) => ({ name, value: Math.round(value) }));
  if (expensePieData.length === 0) expensePieData.push({ name: 'No Expenses', value: 1 });

  // Chart: Finance overview (revenue vs expenses)
  const revenueForOverview = bookingsForRevenue.reduce((sum, b) => {
    const ev = events.find(e => e.id === b.eventId);
    return sum + (ev ? parseFloat(ev.price || 0) : 0);
  }, 0);
  const expensesForOverview = expensesForRevenue.reduce((sum, ex) => sum + parseFloat(ex.amount || 0), 0);
  const netProfitForOverview = revenueForOverview - expensesForOverview;

  const financeData = [
    { name: 'Revenue', value: revenueForOverview },
    { name: 'Expenses', value: expensesForOverview },
    ...(isSuperAdmin ? [{ name: 'Salaries', value: totalSalaries }] : []),
    { name: 'Net Profit', value: Math.max(0, netProfitForOverview) }
  ];

  // Chart: Staff roles breakdown pie
  const roleMap = {};
  staffMembers.forEach(s => { roleMap[s.role] = (roleMap[s.role] || 0) + 1; });
  const staffPieData = Object.entries(roleMap).map(([name, value]) => ({
    name: name.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
    value
  }));

  // Stage planning progress across events
  const stageMap = { 'Planning': [], 'Venue Setup': [], 'Rehearsal': [], 'Live': [], 'Wrap-Up': [] };
  events.forEach(ev => { 
    const s = ev.progressStage || 'Planning'; 
    if (stageMap[s]) stageMap[s].push(ev.title); 
    else stageMap[s] = [ev.title];
  });
  const stagingData = Object.entries(stageMap).map(([name, eventList]) => ({ name, value: eventList.length, eventsList: eventList }));

  const upcomingEvents = [...events].sort((a, b) => new Date(a.date) - new Date(b.date)).slice(0, 4);
  const recentBookings = [...bookings].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 5);

  const getRoleLabel = role => ({ super_admin: 'Super Admin', event_manager: 'Event Manager', finance_manager: 'Finance Manager', venue_manager: 'Venue Manager', staff: 'Staff Operations' }[role] || 'Client User');

  return (
    <div className="animate-fade-in">
      {/* Welcome Row */}
      <div className="dashboard-welcome">
        <div>
          <h1 className="text-gradient">Welcome back, {user?.name}!</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            Authority Profile: <span className="role-indicator-badge">{getRoleLabel(user?.role)}</span>
          </p>
        </div>
        {canCreate && <Link to="/events" className="btn btn-primary"><Plus size={18} /> Create Event</Link>}
      </div>

      {/* Global Event Filter Panel */}
      <div className="glass-panel" style={{ marginBottom: '24px', padding: '20px', display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap', borderLeft: '4px solid #66fcf1' }}>
        <div>
          <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '1px' }}>Event Category</label>
          <select 
            value={selectedCategory} 
            onChange={(e) => { setSelectedCategory(e.target.value); setSelectedEventId('All'); }}
            style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(102,252,241,0.2)', color: '#fff', padding: '8px 16px', borderRadius: '8px', fontSize: '13px', outline: 'none', cursor: 'pointer', minWidth: '180px', transition: 'all 0.3s ease' }}
          >
            {categories.map(c => <option key={c} value={c} style={{ color: '#000' }}>{c}</option>)}
          </select>
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '1px' }}>Specific Event</label>
          <select 
            value={selectedEventId} 
            onChange={(e) => setSelectedEventId(e.target.value)}
            style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(102,252,241,0.2)', color: '#fff', padding: '8px 16px', borderRadius: '8px', fontSize: '13px', outline: 'none', cursor: 'pointer', minWidth: '240px', transition: 'all 0.3s ease' }}
          >
            <option value="All" style={{ color: '#000' }}>All Events</option>
            {baseEvents.filter(e => selectedCategory === 'All' || e.category === selectedCategory).map(e => (
              <option key={e.id} value={e.id} style={{ color: '#000' }}>{e.title}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Event Details Card (Shows when a specific event is selected) */}
      {selectedEventId !== 'All' && (
        <div className="glass-panel" style={{ marginBottom: '24px', padding: '24px', background: 'linear-gradient(135deg, rgba(11,12,16,0.8) 0%, rgba(31,40,51,0.8) 100%)', border: '1px solid rgba(102,252,241,0.3)' }}>
          {events.map(ev => (
            <div key={ev.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div>
                  <h2 style={{ color: '#fff', margin: 0, fontSize: '20px' }}>{ev.title}</h2>
                  <span style={{ display: 'inline-block', background: 'rgba(102,252,241,0.1)', color: '#66fcf1', padding: '4px 10px', borderRadius: '4px', fontSize: '11px', marginTop: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{ev.category}</span>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ display: 'inline-block', background: ev.published ? 'rgba(46,204,113,0.1)' : 'rgba(243,156,18,0.1)', color: ev.published ? '#2ecc71' : '#f39c12', padding: '4px 10px', borderRadius: '4px', fontSize: '11px', textTransform: 'uppercase', fontWeight: 'bold' }}>
                    {ev.published ? 'Published' : 'Draft'}
                  </span>
                  <p style={{ margin: '8px 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>Status: <strong>{ev.progressStage || 'Planning'}</strong></p>
                </div>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '16px' }}>
                <div>
                  <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-secondary)' }}>Date & Time</p>
                  <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#fff' }}>{ev.date} @ {ev.time} ({ev.duration} hrs)</p>
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-secondary)' }}>Venue</p>
                  <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#fff' }}>{ev.location}</p>
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-secondary)' }}>Guest Count / Capacity</p>
                  <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#fff' }}>{ev.booked} / {ev.capacity}</p>
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-secondary)' }}>Ticket Price</p>
                  <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#fff' }}>${ev.price}</p>
                </div>
              </div>
              <p style={{ margin: '16px 0 0', fontSize: '13px', color: '#a0a8b8', lineHeight: '1.5' }}>{ev.description}</p>
            </div>
          ))}
        </div>
      )}

      {/* KPI Cards */}
      <div className="dashboard-stats">
        <div className="glass-panel stat-card">
          <div className="stat-icon" style={{ background: 'rgba(102,252,241,0.1)', color: 'var(--accent-color)' }}><CalendarDays size={22} /></div>
          <div className="stat-info"><p>Active Events</p><h3>{events.length}</h3><span className="stat-sub">Live events listed</span></div>
        </div>
        <div className="glass-panel stat-card">
          <div className="stat-icon" style={{ background: 'rgba(46,204,113,0.1)', color: '#2ecc71' }}><Users size={22} /></div>
          <div className="stat-info"><p>Total Bookings</p><h3>{bookings.length}</h3><span className="stat-sub">Registered attendees</span></div>
        </div>
        {showRevenue && (
          <div className="glass-panel stat-card">
            <div className="stat-icon" style={{ background: 'rgba(255,215,0,0.1)', color: '#ffd700' }}><DollarSign size={22} /></div>
            <div className="stat-info"><p>Live Revenue</p><h3 style={{ color: '#ffd700' }}>${totalRevenue.toLocaleString()}</h3><span className="stat-sub">Ticket earnings</span></div>
          </div>
        )}
        {showRevenue && (
          <div className="glass-panel stat-card">
            <div className="stat-icon" style={{ background: netProfit >= 0 ? 'rgba(46,204,113,0.1)' : 'rgba(231,76,60,0.1)', color: netProfit >= 0 ? '#2ecc71' : '#e74c3c' }}><TrendingUp size={22} /></div>
            <div className="stat-info"><p>Net Profit</p><h3 style={{ color: netProfit >= 0 ? '#2ecc71' : '#e74c3c' }}>${netProfit.toLocaleString()}</h3><span className="stat-sub">{totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) : 0}% margin</span></div>
          </div>
        )}
        {showVenues && (
          <div className="glass-panel stat-card">
            <div className="stat-icon" style={{ background: 'rgba(186,85,211,0.1)', color: '#ba55d3' }}><Landmark size={22} /></div>
            <div className="stat-info"><p>Venues</p><h3>{venues.length}</h3><span className="stat-sub">Registered locations</span></div>
          </div>
        )}
        {canCreate && (
          <div className="glass-panel stat-card">
            <div className="stat-icon" style={{ background: 'rgba(52,152,219,0.1)', color: '#3498db' }}><Users size={22} /></div>
            <div className="stat-info"><p>Active Clients</p><h3>{activeClientsCount}</h3><span className="stat-sub">Verified partners</span></div>
          </div>
        )}
        {canCreate && (
          <div className="glass-panel stat-card">
            <div className="stat-icon" style={{ background: 'rgba(231,76,60,0.1)', color: '#e74c3c' }}><ShieldAlert size={22} /></div>
            <div className="stat-info"><p>Pending Requests</p><h3>{pendingRequestsCount}</h3><span className="stat-sub">Awaiting action</span></div>
          </div>
        )}
        <div className="glass-panel stat-card">
          <div className="stat-icon" style={{ background: 'rgba(102,252,241,0.08)', color: 'var(--accent-color)' }}><Sparkles size={22} /></div>
          <div className="stat-info"><p>Avg. Occupancy</p><h3>{occupancyRate}%</h3><span className="stat-sub">Overall fill rate</span></div>
        </div>
        {isSuperAdmin && (
          <div className="glass-panel stat-card">
            <div className="stat-icon" style={{ background: 'rgba(230,126,34,0.1)', color: '#e67e22' }}><BellRing size={22} /></div>
            <div className="stat-info"><p>Monthly Payroll</p><h3>${totalSalaries.toLocaleString()}</h3><span className="stat-sub">{staffMembers.length} staff members</span></div>
          </div>
        )}
      </div>

      {/* ─── ANALYTICS CHARTS SECTION ─── */}
      {showRevenue && (
        <div style={{ marginTop: '32px' }}>
          <div className="section-header" style={{ marginBottom: '20px' }}>
            <h2>Analytics & Intelligence</h2>
          </div>

          {/* Row 1: Revenue Line Chart + Finance Bar */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '20px', marginBottom: '20px' }}>
            <div className="glass-panel" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-secondary)', margin: 0 }}>
                  📈 Revenue & Bookings
                </h3>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  {revenueFilter === 'customYear' && (
                    <input 
                      type="number" 
                      value={customYearInput} 
                      onChange={(e) => setCustomYearInput(e.target.value)} 
                      style={{ 
                        background: 'rgba(255,255,255,0.05)', 
                        border: '1px solid rgba(255,255,255,0.1)', 
                        color: '#fff', 
                        padding: '4px 8px', 
                        borderRadius: '4px', 
                        width: '70px',
                        fontSize: '12px' 
                      }} 
                    />
                  )}
                  <select 
                    value={revenueFilter} 
                    onChange={(e) => setRevenueFilter(e.target.value)}
                    style={{ 
                      background: 'rgba(255,255,255,0.05)', 
                      border: '1px solid rgba(255,255,255,0.1)', 
                      color: '#fff', 
                      padding: '4px 8px', 
                      borderRadius: '4px',
                      fontSize: '12px',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="today" style={{ color: '#000' }}>Today</option>
                    <option value="last7days" style={{ color: '#000' }}>Last 7 Days</option>
                    <option value="month" style={{ color: '#000' }}>Last 30 Days</option>
                    <option value="year" style={{ color: '#000' }}>This Year</option>
                    <option value="customYear" style={{ color: '#000' }}>Custom Year</option>
                  </select>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={revenueByDay}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#66fcf1" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#66fcf1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="day" tick={{ fill: '#a0a8b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#a0a8b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area type="monotone" dataKey="revenue" name="Revenue ($)" stroke="#66fcf1" fill="url(#revGrad)" strokeWidth={2} dot={{ fill: '#66fcf1', r: 3 }} />
                  <Line type="monotone" dataKey="bookings" name="Bookings" stroke="#f39c12" strokeWidth={2} dot={{ fill: '#f39c12', r: 3 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="glass-panel" style={{ padding: '24px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '20px', color: 'var(--text-secondary)' }}>💰 Financial Overview</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={financeData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
                  <XAxis type="number" tick={{ fill: '#a0a8b8', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                  <YAxis type="category" dataKey="name" tick={{ fill: '#a0a8b8', fontSize: 11 }} axisLine={false} tickLine={false} width={70} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="value" name="Revenue" radius={[0, 6, 6, 0]}>
                    {financeData.map((entry, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Row 2: Expense Pie + Event Categories Bar */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: '20px', marginBottom: '20px' }}>
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '20px', color: 'var(--text-secondary)' }}>🍩 Expense Breakdown</h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={expensePieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" nameKey="name" paddingAngle={3}>
                    {expensePieData.map((entry, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h3 style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-secondary)', margin: 0 }}>🎭 Events by Category</h3>
                  <select 
                    value={eventStatusFilter} 
                    onChange={(e) => setEventStatusFilter(e.target.value)}
                    style={{ 
                      background: 'rgba(255,255,255,0.05)', 
                      border: '1px solid rgba(255,255,255,0.1)', 
                      color: '#fff', 
                      padding: '4px 8px', 
                      borderRadius: '4px',
                      fontSize: '12px',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="All" style={{ color: '#000' }}>All Statuses</option>
                    <option value="Ongoing" style={{ color: '#000' }}>Ongoing (Running)</option>
                    <option value="Upcoming" style={{ color: '#000' }}>Upcoming</option>
                    <option value="Closed" style={{ color: '#000' }}>Closed (Past)</option>
                  </select>
                </div>
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={categoryData.length > 0 ? categoryData : [{ name: 'No Events', count: 0 }]}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                    <XAxis dataKey="name" tick={{ fill: '#a0a8b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#a0a8b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="count" name="Events" radius={[6, 6, 0, 0]}>
                      {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Event List filtered by Status and Sorted by Date */}
              <div style={{ marginTop: '16px', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '12px' }}>
                <div style={{ fontWeight: '600', color: 'var(--text-secondary)', fontSize: '11px', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {eventStatusFilter === 'All' ? 'All' : eventStatusFilter} Events (by Date):
                </div>
                {statusFilteredEvents.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '12px', color: 'rgba(255,255,255,0.3)', fontStyle: 'italic' }}>No matching events found</p>
                ) : (
                  <div style={{ maxHeight: '80px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {[...statusFilteredEvents].sort((a, b) => new Date(a.date) - new Date(b.date)).map(ev => {
                      const status = getEventStatus(ev);
                      const statusColor = status === 'Ongoing' ? '#2ecc71' : status === 'Upcoming' ? '#66fcf1' : '#e74c3c';
                      return (
                        <div key={ev.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', background: 'rgba(255,255,255,0.02)', padding: '4px 8px', borderRadius: '4px' }}>
                          <span style={{ color: '#fff', fontWeight: '500' }}>{ev.title}</span>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>{ev.date}</span>
                            <span style={{ fontSize: '9px', background: `${statusColor}1A`, color: statusColor, padding: '2px 6px', borderRadius: '4px', textTransform: 'uppercase', fontWeight: 'bold' }}>{status}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Row 3: Event Occupancy Radial + Stage Progress + Staff Pie */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px', marginBottom: '20px' }}>
            <div className="glass-panel" style={{ padding: '24px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '20px', color: 'var(--text-secondary)' }}>🎯 Event Occupancy (Top 5)</h3>
              <ResponsiveContainer width="100%" height={200}>
                <RadialBarChart cx="50%" cy="50%" innerRadius="15%" outerRadius="90%" data={occupancyData.length > 0 ? occupancyData : [{ name: 'No Data', occupancy: 0, fill: '#333' }]} startAngle={180} endAngle={-180}>
                  <RadialBar minAngle={15} dataKey="occupancy" name="Occupancy %" label={{ position: 'insideStart', fill: '#fff', fontSize: 9 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                </RadialBarChart>
              </ResponsiveContainer>
            </div>

            <div className="glass-panel" style={{ padding: '24px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '20px', color: 'var(--text-secondary)' }}>🚀 Event Stage Planning</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={stagingData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="name" tick={{ fill: '#a0a8b8', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#a0a8b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="value" name="Events" radius={[4, 4, 0, 0]}>
                    {stagingData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {isSuperAdmin && (
              <div className="glass-panel" style={{ padding: '24px' }}>
                <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '20px', color: 'var(--text-secondary)' }}>👥 Staff Role Distribution</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={staffPieData.length > 0 ? staffPieData : [{ name: 'No Staff', value: 1 }]} cx="50%" cy="50%" outerRadius={75} dataKey="value" nameKey="name">
                      {staffPieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '10px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Upcoming Events + Recent Bookings */}
      <div className="dashboard-grid" style={{ marginTop: '12px' }}>
        <div className="dashboard-column">
          <div className="section-header">
            <h2>Upcoming Events Schedule</h2>
            <Link to="/events" className="view-all-link">View All <ChevronRight size={16} /></Link>
          </div>
          <div className="upcoming-events">
            {upcomingEvents.length === 0 ? (
              <div className="glass-panel empty-dash">
                <Inbox size={32} style={{ opacity: 0.5 }} />
                <p>No active events scheduled yet.</p>
                <Link to="/events" className="btn btn-outline" style={{ marginTop: '8px' }}>Create Your First Event</Link>
              </div>
            ) : (
              upcomingEvents.map(event => {
                const dateObj = parseISO(event.date);
                const fillPercentage = (event.booked / event.capacity) * 100;
                const isFull = event.booked >= event.capacity;
                return (
                  <div key={event.id} className="glass-panel dash-event-card">
                    <div className="dec-date">
                      <span className="month">{format(dateObj, 'MMM')}</span>
                      <span className="day">{format(dateObj, 'dd')}</span>
                    </div>
                    <div className="dec-info">
                      <h4>{event.title}</h4>
                      <p><span>📍 {event.location || 'Location TBA'}</span><span>• 🕒 {event.time}</span></p>
                      <div className="mini-bar">
                        <div className="mini-fill" style={{ width: `${fillPercentage}%`, background: isFull ? 'var(--danger)' : 'var(--accent-color)' }} />
                      </div>
                    </div>
                    <div className="dec-badge">
                      {isFull ? <span className="full-badge">Sold Out</span> : <span className="open-badge">{event.capacity - event.booked} left</span>}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="dashboard-column" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <div className="section-header">
              <h2>Recent Reservations</h2>
              <Link to="/bookings" className="view-all-link">View All <ChevronRight size={16} /></Link>
            </div>
            <div className="glass-panel recent-bookings">
              {recentBookings.length === 0 ? (
                <div className="empty-dash" style={{ padding: '36px 20px' }}>
                  <Activity size={24} style={{ opacity: 0.5 }} />
                  <p style={{ marginTop: '8px' }}>No bookings logged yet.</p>
                </div>
              ) : (
                recentBookings.map((b, idx) => {
                  const event = events.find(e => e.id === b.eventId);
                  return (
                    <div key={b.id} className={`recent-booking-row ${idx < recentBookings.length - 1 ? 'has-border' : ''}`}>
                      <div className="rb-avatar">{b.userName.substring(0, 2).toUpperCase()}</div>
                      <div className="rb-info">
                        <strong>{b.userName}</strong>
                        <span>registered for <em>{event?.title || 'Unknown'}</em></span>
                      </div>
                      <div className="rb-time"><span>{format(new Date(b.timestamp), 'h:mm a')}</span></div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="glass-panel dashboard-alerts-card" style={{ padding: '16px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BellRing size={16} color="var(--accent-color)" /> Alerts & System Health
            </h3>
            <div className="alert-item">
              <span className="bullet green"></span>
              <div>
                <strong>System Online</strong>
                <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>All services operating normally.</p>
              </div>
            </div>
            {pendingPaymentsCount > 0 && (
              <div className="alert-item" style={{ marginTop: '10px' }}>
                <span className="bullet orange"></span>
                <div>
                  <strong>{pendingPaymentsCount} Outstanding Payment{pendingPaymentsCount > 1 ? 's' : ''}</strong>
                  <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>Pending client dues need follow-up.</p>
                </div>
              </div>
            )}
            {events.filter(e => e.published === false).length > 0 && (
              <div className="alert-item" style={{ marginTop: '10px' }}>
                <span className="bullet orange"></span>
                <div>
                  <strong>Draft Items Present</strong>
                  <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    {events.filter(e => !e.published).length} unpublished event draft(s) hidden from clients.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
