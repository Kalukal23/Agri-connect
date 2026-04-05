import { createContext, useContext, useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { useTranslation } from 'react-i18next';

const NotificationContext = createContext();

export const useNotifications = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const toast = useToast();
  
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadByType, setUnreadByType] = useState({});
  const lastIdRef = useRef(null);

  const fetchNotifications = async () => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      setUnreadByType({});
      return;
    }

    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      
      const response = await axios.get('/api/notifications?limit=10', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const newNotifications = response.data.notifications;
      const newUnreadCount = response.data.unread_count;
      const newUnreadByType = response.data.unread_by_type || {};
      
      if (newNotifications.length > 0) {
        const latestNotif = newNotifications[0];
        
        if (lastIdRef.current !== null && 
            latestNotif.id !== lastIdRef.current && 
            !latestNotif.is_read) {
          
          let msgKey = 'notifications.newNotification';
          if (latestNotif.type === 'advice') msgKey = 'notifications.newAdvice';
          else if (latestNotif.type === 'weather_alert') msgKey = 'notifications.newWeatherAlert';
          else if (latestNotif.type === 'price_change') msgKey = 'notifications.newPriceChange';
          else if (latestNotif.type === 'question_answered') msgKey = 'notifications.newAnswer';
          
          toast.info(t(msgKey), 5000);
        }
        lastIdRef.current = latestNotif.id;
      }
      
      setNotifications(newNotifications);
      setUnreadCount(newUnreadCount);
      setUnreadByType(newUnreadByType);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const markAsRead = async (id) => {
    try {
      const token = localStorage.getItem('token');
      await axios.patch(`/api/notifications/${id}/read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const updatedNotif = notifications.find(n => n.id === id);
      if (updatedNotif && !updatedNotif.is_read) {
        setUnreadCount(Math.max(0, unreadCount - 1));
        const type = updatedNotif.type;
        setUnreadByType(prev => ({
          ...prev,
          [type]: Math.max(0, (prev[type] || 0) - 1)
        }));
      }

      setNotifications(notifications.map(n => 
        n.id === id ? { ...n, is_read: true } : n
      ));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.patch('/api/notifications/read-all', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(notifications.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
      setUnreadByType({});
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  return (
    <NotificationContext.Provider value={{
      notifications,
      unreadCount,
      unreadByType,
      fetchNotifications,
      markAsRead,
      markAllAsRead
    }}>
      {children}
    </NotificationContext.Provider>
  );
};
