import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext({
  user: null,
  users: [],
  login: () => ({ success: false }),
  signup: () => ({ success: false }),
  logout: () => {},
  updateProfile: () => ({ success: false }),
  forgotPassword: () => ({ success: false }),
  addStaffMember: () => ({ success: false }),
  removeStaffMember: () => ({ success: false }),
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('currentUser');
    return saved ? JSON.parse(saved) : null;
  });

  const [users, setUsers] = useState(() => {
    const defaultUsers = [
      {
        id: 'super-admin-id',
        name: 'Alex Mercer (Admin)',
        email: 'admin@evntify.com',
        password: 'password123',
        phone: '+919876543210',
        role: 'super_admin',
        avatar: 'AM',
        createdAt: new Date().toISOString()
      },
      {
        id: 'event-manager-id',
        name: 'Sarah Connor (Events)',
        email: 'manager@evntify.com',
        password: 'password123',
        phone: '+919876543211',
        role: 'event_manager',
        avatar: 'SC',
        createdAt: new Date().toISOString()
      },
      {
        id: 'finance-manager-id',
        name: 'Bruce Wayne (Finance)',
        email: 'finance@evntify.com',
        password: 'password123',
        phone: '+919876543212',
        role: 'finance_manager',
        avatar: 'BW',
        createdAt: new Date().toISOString()
      },
      {
        id: 'venue-manager-id',
        name: 'Diana Prince (Venues)',
        email: 'venue@evntify.com',
        password: 'password123',
        role: 'venue_manager',
        phone: '+919876543213',
        avatar: 'DP',
        createdAt: new Date().toISOString()
      },
      {
        id: 'staff-id',
        name: 'Peter Parker (Staff)',
        email: 'staff@evntify.com',
        password: 'password123',
        role: 'staff',
        phone: '+919876543214',
        avatar: 'PP',
        createdAt: new Date().toISOString()
      },
      {
        id: 'client-id',
        name: 'Clark Kent (User)',
        email: 'user@evntify.com',
        password: 'password123',
        role: 'client',
        phone: '+919876543215',
        avatar: 'CK',
        createdAt: new Date().toISOString()
      }
    ];

    const saved = localStorage.getItem('users');
    let parsedSaved = null;
    try {
      if (saved) parsedSaved = JSON.parse(saved);
    } catch (e) {
      console.error('Error parsing saved users:', e);
    }

    if (Array.isArray(parsedSaved) && parsedSaved.length > 0) {
      // Ensure the default admin exists, if not, append default accounts that are missing
      const hasAdmin = parsedSaved.some(u => u.email.toLowerCase() === 'admin@evntify.com');
      if (!hasAdmin) {
        const missingDefaults = defaultUsers.filter(du => !parsedSaved.some(su => su.email.toLowerCase() === du.email.toLowerCase()));
        return [...parsedSaved, ...missingDefaults];
      }
      return parsedSaved;
    }

    return defaultUsers;
  });

  useEffect(() => {
    localStorage.setItem('users', JSON.stringify(users));
    if (window.electronAPI && window.electronAPI.getMongoStatus) {
      window.electronAPI.getMongoStatus().then(res => {
        if (res.status === 'connected' && window.electronAPI.saveMongoData) {
          window.electronAPI.saveMongoData('users', users).catch(err => {
            console.error('Error syncing users to MongoDB:', err);
          });
        }
      });
    }
  }, [users]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('currentUser', JSON.stringify(user));
    } else {
      localStorage.removeItem('currentUser');
    }
  }, [user]);

  const signup = ({ name, email, password, phone }) => {
    const exists = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (exists) return { success: false, message: 'An account with this email already exists.' };

    const newUser = {
      id: Date.now().toString(),
      name,
      email: email.toLowerCase(),
      password,
      phone: phone || '',
      role: 'user', // Default signup is standard 'user' (pending client approval)
      avatar: name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase(),
      createdAt: new Date().toISOString(),
    };

    setUsers(prev => [...prev, newUser]);
    const { password: _, ...safeUser } = newUser;
    setUser(safeUser);
    return { success: true };
  };

  const login = ({ email, password }) => {
    const found = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
    if (!found) return { success: false, message: 'Invalid email or password.' };
    const { password: _, ...safeUser } = found;
    setUser(safeUser);
    return { success: true };
  };

  const logout = () => {
    setUser(null);
  };

  const updateProfile = (updates) => {
    const updated = { ...user, ...updates };
    setUser(updated);
    setUsers(prev => prev.map(u => u.id === user.id ? { ...u, ...updates } : u));
    return { success: true };
  };

  const forgotPassword = (email) => {
    const found = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!found) return { success: false, message: 'No registered user matches this email.' };
    return { success: true, message: `Mock password recovery email dispatched to ${email}!` };
  };

  const addStaffMember = ({ name, email, password, role, salary = 0, phone = '', joinedDate = '' }) => {
    const exists = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (exists) return { success: false, message: 'Email already registered.' };

    const newStaff = {
      id: Date.now().toString(),
      name,
      email: email.toLowerCase(),
      password,
      role,
      phone: phone || '',
      salary: parseFloat(salary) || 0,
      joinedDate: joinedDate || new Date().toISOString().split('T')[0],
      avatar: name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase(),
      createdAt: new Date().toISOString(),
    };

    setUsers(prev => [...prev, newStaff]);
    return { success: true };
  };

  const removeStaffMember = (id) => {
    setUsers(prev => prev.filter(u => u.id !== id));
    return { success: true };
  };

  const approveClient = (userId) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: 'client' } : u));
    if (user && user.id === userId) {
      setUser(prev => ({ ...prev, role: 'client' }));
    }
    return { success: true };
  };

  return (
    <AuthContext.Provider value={{ user, users, login, signup, logout, updateProfile, forgotPassword, addStaffMember, removeStaffMember, approveClient }}>
      {children}
    </AuthContext.Provider>
  );
};
