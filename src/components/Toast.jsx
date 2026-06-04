import React from 'react';
import { useNotification } from '../context/NotificationContext';
import { CheckCircle, XCircle, AlertCircle, Info, X } from 'lucide-react';
import './Toast.css';

const icons = {
  success: <CheckCircle size={20} />,
  error: <XCircle size={20} />,
  warning: <AlertCircle size={20} />,
  info: <Info size={20} />,
};

export default function ToastContainer() {
  const { notifications, removeNotification } = useNotification();

  return (
    <div className="toast-container" aria-live="polite">
      {notifications.map(n => (
        <div key={n.id} className={`toast toast-${n.type} animate-slide-in`}>
          <div className="toast-icon">{icons[n.type]}</div>
          <div className="toast-body">
            {n.title && <strong className="toast-title">{n.title}</strong>}
            {n.message && <p className="toast-message">{n.message}</p>}
          </div>
          <button className="toast-close" onClick={() => removeNotification(n.id)}>
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
