import React, { createContext, useContext, useState, useCallback } from 'react';

const NotificationContext = createContext({
  notify: {
    success: () => {},
    error: () => {},
    warning: () => {},
    info: () => {},
  },
  notifications: [],
  removeNotification: () => {},
});

export const useNotification = () => useContext(NotificationContext);

let idCounter = 0;

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);

  const addNotification = useCallback(({ type = 'success', title, message, duration = 4000 }) => {
    const id = ++idCounter;
    setNotifications(prev => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, duration);
  }, []);

  const removeNotification = useCallback((id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const notify = {
    success: (title, message) => addNotification({ type: 'success', title, message }),
    error: (title, message) => addNotification({ type: 'error', title, message }),
    info: (title, message) => addNotification({ type: 'info', title, message }),
    warning: (title, message) => addNotification({ type: 'warning', title, message }),
  };

  return (
    <NotificationContext.Provider value={{ notify, notifications, removeNotification }}>
      {children}
    </NotificationContext.Provider>
  );
};
