import React, { useState } from 'react';
import { useEventContext } from '../context/EventContext';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { 
  Package, Plus, Trash2, Edit3, Share2, ClipboardList, CheckCircle2, XCircle, AlertCircle, Calendar, User, ArrowRightLeft, Users, Landmark
} from 'lucide-react';
import './Inventory.css';

export default function Inventory() {
  const { 
    inventory, allotments, events, addInventoryItem, updateInventoryItem, deleteInventoryItem, allotInventoryItem, removeAllotment 
  } = useEventContext();
  const { users } = useAuth();
  const { notify } = useNotification();

  // Local state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAllotModal, setShowAllotModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  
  // Forms state
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('Audio');
  const [totalQty, setTotalQty] = useState(1);
  const [description, setDescription] = useState('');

  // Allotment state
  const [selectedItemId, setSelectedItemId] = useState('');
  const [assignType, setAssignType] = useState('staff'); // 'staff', 'client', 'event'
  const [assignedToId, setAssignedToId] = useState('');
  const [allotQty, setAllotQty] = useState(1);
  const [allotDate, setAllotDate] = useState(new Date().toISOString().split('T')[0]);

  // Filters for lists
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('items'); // 'items' or 'allotments'

  // Filter users based on role
  const staffMembers = users.filter(u => ['super_admin', 'event_manager', 'finance_manager', 'venue_manager', 'staff'].includes(u.role));
  const clients = users.filter(u => u.role === 'client');

  const resetForm = () => {
    setName('');
    setSku('');
    setCategory('Audio');
    setTotalQty(1);
    setDescription('');
    setEditingItem(null);
  };

  const resetAllotForm = () => {
    setSelectedItemId(inventory[0]?.id || '');
    setAssignType('staff');
    setAssignedToId('');
    setAllotQty(1);
    setAllotDate(new Date().toISOString().split('T')[0]);
  };

  const handleSaveItem = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      notify.error('Error', 'Item name is required.');
      return;
    }

    if (editingItem) {
      updateInventoryItem(editingItem.id, { name, sku, category, totalQty: parseInt(totalQty, 10), description });
      notify.success('Updated', 'Inventory item details updated.');
    } else {
      addInventoryItem({ name, sku, category, totalQty: parseInt(totalQty, 10), description });
      notify.success('Added', 'New inventory item added.');
    }
    setShowAddModal(false);
    resetForm();
  };

  const handleEditClick = (item) => {
    setEditingItem(item);
    setName(item.name);
    setSku(item.sku);
    setCategory(item.category);
    setTotalQty(item.totalQty);
    setDescription(item.description || '');
    setShowAddModal(true);
  };

  const handleDeleteClick = (itemId) => {
    if (window.confirm('Are you sure you want to delete this inventory item? This will also release all active allotments.')) {
      deleteInventoryItem(itemId);
      notify.success('Deleted', 'Inventory item removed successfully.');
    }
  };

  const handleAllotSubmit = (e) => {
    e.preventDefault();
    if (!selectedItemId) {
      notify.error('Error', 'Please select an item to allot.');
      return;
    }
    if (!assignedToId) {
      notify.error('Error', 'Please select an assignee.');
      return;
    }

    let assignedToName = '';
    if (assignType === 'staff') {
      const u = staffMembers.find(member => member.id === assignedToId);
      assignedToName = u ? u.name : 'Unknown Staff';
    } else if (assignType === 'client') {
      const u = clients.find(client => client.id === assignedToId);
      assignedToName = u ? u.name : 'Unknown Client';
    } else if (assignType === 'event') {
      const ev = events.find(event => event.id === assignedToId);
      assignedToName = ev ? ev.title : 'Unknown Event';
    }

    const res = allotInventoryItem(selectedItemId, {
      type: assignType,
      assignedToId,
      assignedToName,
      qty: parseInt(allotQty, 10),
      date: allotDate
    });

    if (res.success) {
      notify.success('Allocated', 'Inventory items allocated successfully.');
      setShowAllotModal(false);
      resetAllotForm();
    } else {
      notify.error('Allocation Failed', res.message);
    }
  };

  const handleReleaseAllotment = (allotId) => {
    if (window.confirm('Are you sure you want to release this allocation? The items will be returned to available inventory.')) {
      removeAllotment(allotId);
      notify.success('Returned', 'Allocated inventory returned to stock.');
    }
  };

  // Calculations for overview stats
  const totalItemsCount = inventory.reduce((sum, item) => sum + item.totalQty, 0);
  const totalAvailableCount = inventory.reduce((sum, item) => sum + item.availableQty, 0);
  const totalAllottedCount = totalItemsCount - totalAvailableCount;

  // Filter inventory items based on search
  const filteredInventory = inventory.filter(item => 
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    item.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="inventory-container animate-fade-in">
      {/* Header section */}
      <div className="inventory-header-row">
        <div>
          <h1>Hardware & Assets Inventory</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>Track hardware gear, furniture, and assign assets to events, staff, or clients.</p>
        </div>
        <div className="action-buttons">
          <button className="btn btn-outline" onClick={() => { resetAllotForm(); setShowAllotModal(true); }}>
            <Share2 size={16} /> Allot Assets
          </button>
          <button className="btn btn-primary" onClick={() => { resetForm(); setShowAddModal(true); }}>
            <Plus size={16} /> Add Item
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="inventory-stats-grid">
        <div className="glass-panel stat-card">
          <div className="stat-icon" style={{ background: 'rgba(102,252,241,0.08)', color: 'var(--accent-color)' }}><Package size={22} /></div>
          <div className="stat-info">
            <p>Total Stocked Units</p>
            <h3>{totalItemsCount}</h3>
            <span className="stat-sub">Across {inventory.length} gear types</span>
          </div>
        </div>
        <div className="glass-panel stat-card">
          <div className="stat-icon" style={{ background: 'rgba(46,204,113,0.08)', color: '#2ecc71' }}><CheckCircle2 size={22} /></div>
          <div className="stat-info">
            <p>Available Gear</p>
            <h3>{totalAvailableCount}</h3>
            <span className="stat-sub">Ready to deploy</span>
          </div>
        </div>
        <div className="glass-panel stat-card">
          <div className="stat-icon" style={{ background: 'rgba(230,126,34,0.08)', color: '#e67e22' }}><ArrowRightLeft size={22} /></div>
          <div className="stat-info">
            <p>Units Dispatched</p>
            <h3>{totalAllottedCount}</h3>
            <span className="stat-sub">{allotments.length} active assignments</span>
          </div>
        </div>
      </div>

      {/* Main Tabs */}
      <div className="tabs-container">
        <div className="tabs-header">
          <button className={`tab-btn ${activeTab === 'items' ? 'active' : ''}`} onClick={() => setActiveTab('items')}>
            <ClipboardList size={16} /> Equipment Registry
          </button>
          <button className={`tab-btn ${activeTab === 'allotments' ? 'active' : ''}`} onClick={() => setActiveTab('allotments')}>
            <Share2 size={16} /> Allocation Log
          </button>
        </div>
        
        {activeTab === 'items' && (
          <div className="search-bar-container">
            <input 
              type="text" 
              placeholder="Search gear by name, category, or SKU..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field search-input"
            />
          </div>
        )}
      </div>

      {/* Tab Contents */}
      <div className="tab-body">
        {activeTab === 'items' && (
          <div className="glass-panel table-panel">
            <div className="table-responsive">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Equipment Name</th>
                    <th>SKU / Serial</th>
                    <th>Category</th>
                    <th>Stock status</th>
                    <th>Total</th>
                    <th>Available</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInventory.length === 0 ? (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
                        <AlertCircle size={24} style={{ marginBottom: '8px', color: 'var(--accent-color)', display: 'inline-block' }} />
                        <p>No inventory items registered matching your search.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredInventory.map(item => {
                      const isLow = item.availableQty === 0;
                      const isWarning = item.availableQty > 0 && item.availableQty < item.totalQty * 0.2;
                      const statusColor = isLow ? '#e74c3c' : isWarning ? '#f39c12' : '#2ecc71';
                      const statusLabel = isLow ? 'Out of Stock' : isWarning ? 'Low Stock' : 'Good';

                      return (
                        <tr key={item.id}>
                          <td style={{ fontWeight: '600', color: '#fff' }}>
                            <div>{item.name}</div>
                            <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 'normal' }}>{item.description}</span>
                          </td>
                          <td className="sku-cell">{item.sku}</td>
                          <td><span className="category-badge">{item.category}</span></td>
                          <td>
                            <span style={{ color: statusColor, fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '600' }}>
                              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: statusColor }}></span>
                              {statusLabel}
                            </span>
                          </td>
                          <td style={{ color: '#fff', fontWeight: '500' }}>{item.totalQty}</td>
                          <td style={{ color: statusColor, fontWeight: '700' }}>{item.availableQty}</td>
                          <td>
                            <div className="table-actions">
                              <button className="action-btn edit" onClick={() => handleEditClick(item)} title="Edit Item">
                                <Edit3 size={15} />
                              </button>
                              <button className="action-btn delete" onClick={() => handleDeleteClick(item.id)} title="Delete Item">
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'allotments' && (
          <div className="glass-panel table-panel">
            <div className="table-responsive">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Item Name</th>
                    <th>Assigned To</th>
                    <th>Assignment Type</th>
                    <th>Date Dispatched</th>
                    <th>Quantity</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {allotments.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-secondary)' }}>
                        <Share2 size={24} style={{ marginBottom: '8px', color: 'var(--accent-color)', display: 'inline-block' }} />
                        <p>No equipment is currently allotted to any staff, clients, or events.</p>
                      </td>
                    </tr>
                  ) : (
                    allotments.map(al => {
                      const typeBadgeColor = al.assignedType === 'event' ? '#66fcf1' : al.assignedType === 'staff' ? '#3498db' : '#9b59b6';
                      const typeIcon = al.assignedType === 'event' ? <Landmark size={12} /> : al.assignedType === 'staff' ? <User size={12} /> : <Users size={12} />;

                      return (
                        <tr key={al.id}>
                          <td style={{ fontWeight: '600', color: '#fff' }}>{al.itemName}</td>
                          <td style={{ color: '#fff' }}>{al.assignedToName}</td>
                          <td>
                            <span className="type-badge" style={{ borderColor: typeBadgeColor, color: typeBadgeColor, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                              {typeIcon} {al.assignedType.toUpperCase()}
                            </span>
                          </td>
                          <td style={{ color: 'var(--text-secondary)' }}>{al.date}</td>
                          <td style={{ fontWeight: 'bold', color: 'var(--accent-color)' }}>{al.qty}</td>
                          <td>
                            <button className="release-btn" onClick={() => handleReleaseAllotment(al.id)}>
                              Return Gear
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modal: Add/Edit Inventory Item */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content animate-fade-in">
            <div className="modal-header">
              <h2>{editingItem ? 'Edit Asset Details' : 'Register New Asset'}</h2>
              <button className="close-btn" onClick={() => setShowAddModal(false)}><XCircle size={18} /></button>
            </div>
            <form onSubmit={handleSaveItem}>
              <div className="input-group">
                <label>Item Name</label>
                <input 
                  type="text" 
                  className="input-field"
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  placeholder="e.g. Stage Monitor Speaker"
                  required
                />
              </div>
              <div className="input-group-row">
                <div className="input-group">
                  <label>SKU / Serial No.</label>
                  <input 
                    type="text" 
                    className="input-field"
                    value={sku} 
                    onChange={(e) => setSku(e.target.value)} 
                    placeholder="e.g. AV-MON-02"
                  />
                </div>
                <div className="input-group">
                  <label>Total Units Stocked</label>
                  <input 
                    type="number" 
                    className="input-field"
                    min="1" 
                    value={totalQty} 
                    onChange={(e) => setTotalQty(e.target.value)} 
                    required
                  />
                </div>
              </div>
              <div className="input-group">
                <label>Category</label>
                <select className="input-field select-field" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="Audio">Audio</option>
                  <option value="Lighting">Lighting</option>
                  <option value="Furniture">Furniture</option>
                  <option value="Audio/Visual">Audio/Visual</option>
                  <option value="Decor">Decor</option>
                  <option value="Catering">Catering</option>
                  <option value="Miscellaneous">Miscellaneous</option>
                </select>
              </div>
              <div className="input-group">
                <label>Description / Notes</label>
                <textarea 
                  className="input-field"
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)} 
                  placeholder="Enter specifications, manufacturer detail or placement location..."
                  rows="3"
                />
              </div>
              <div className="form-actions" style={{ marginTop: '24px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingItem ? 'Save Changes' : 'Register'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Allot Assets */}
      {showAllotModal && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content animate-fade-in">
            <div className="modal-header">
              <h2>Allot Inventory Asset</h2>
              <button className="close-btn" onClick={() => setShowAllotModal(false)}><XCircle size={18} /></button>
            </div>
            <form onSubmit={handleAllotSubmit}>
              <div className="input-group">
                <label>Select Asset / Gear</label>
                <select 
                  className="input-field select-field"
                  value={selectedItemId} 
                  onChange={(e) => setSelectedItemId(e.target.value)}
                  required
                >
                  <option value="">-- Choose Item --</option>
                  {inventory.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.name} (SKU: {item.sku}) - Available: {item.availableQty}
                    </option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label>Allot To Type</label>
                <div className="radio-group">
                  <label className="radio-label">
                    <input 
                      type="radio" 
                      name="assignType" 
                      value="staff" 
                      checked={assignType === 'staff'} 
                      onChange={() => { setAssignType('staff'); setAssignedToId(''); }} 
                    />
                    Staff Member
                  </label>
                  <label className="radio-label">
                    <input 
                      type="radio" 
                      name="assignType" 
                      value="client" 
                      checked={assignType === 'client'} 
                      onChange={() => { setAssignType('client'); setAssignedToId(''); }} 
                    />
                    Client Account
                  </label>
                  <label className="radio-label">
                    <input 
                      type="radio" 
                      name="assignType" 
                      value="event" 
                      checked={assignType === 'event'} 
                      onChange={() => { setAssignType('event'); setAssignedToId(''); }} 
                    />
                    Specific Event
                  </label>
                </div>
              </div>

              <div className="input-group">
                <label>Assign To Specific Entity</label>
                <select 
                  className="input-field select-field"
                  value={assignedToId} 
                  onChange={(e) => setAssignedToId(e.target.value)}
                  required
                >
                  <option value="">-- Select Target --</option>
                  {assignType === 'staff' && staffMembers.map(m => (
                    <option key={m.id} value={m.id}>{m.name} ({m.role.replace('_', ' ')})</option>
                  ))}
                  {assignType === 'client' && clients.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                  {assignType === 'event' && events.map(e => (
                    <option key={e.id} value={e.id}>{e.title} ({e.date})</option>
                  ))}
                </select>
              </div>

              <div className="input-group-row">
                <div className="input-group">
                  <label>Quantity to Allocate</label>
                  <input 
                    type="number" 
                    className="input-field"
                    min="1" 
                    value={allotQty} 
                    onChange={(e) => setAllotQty(e.target.value)} 
                    required
                  />
                </div>
                <div className="input-group">
                  <label>Dispatch Date</label>
                  <input 
                    type="date" 
                    className="input-field"
                    value={allotDate} 
                    onChange={(e) => setAllotDate(e.target.value)} 
                    required
                  />
                </div>
              </div>

              <div className="form-actions" style={{ marginTop: '24px' }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowAllotModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Confirm Dispatch</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
