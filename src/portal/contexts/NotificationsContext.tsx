import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { notificationsApi, type AppNotification } from '@/lib/api/communication.api';
import { useAuth } from './AuthContext';

interface NotificationsContextType {
  notifications: AppNotification[];
  unreadNotifications: number;
  unreadMessages: number;
  loading: boolean;
  refresh: () => Promise<void>;
  refreshCounts: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  remove: (id: string) => Promise<void>;
}

const NotificationsContext = createContext<NotificationsContextType | undefined>(undefined);

const POLL_MS = 60_000;

/** Notifications and unread counts for the signed-in user, admin or investor. */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const active = isAuthenticated && !!user;
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [loading, setLoading] = useState(false);
  const lastCount = useRef(0);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [list, counts] = await Promise.all([notificationsApi.list(), notificationsApi.unread()]);
      setNotifications(list);
      setUnreadNotifications(counts.notifications);
      setUnreadMessages(counts.messages);
      lastCount.current = counts.notifications;
    } catch {
      // Counts are best effort; pages show their own errors.
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshCounts = useCallback(async () => {
    try {
      const counts = await notificationsApi.unread();
      setUnreadMessages(counts.messages);
      setUnreadNotifications(counts.notifications);
      // Only reload the list when something new arrived.
      if (counts.notifications !== lastCount.current) {
        lastCount.current = counts.notifications;
        setNotifications(await notificationsApi.list());
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!active) return;
    // Initial load runs outside the effect body so React does not see a synchronous state update.
    const first = setTimeout(refresh, 0);
    const timer = setInterval(() => document.visibilityState === 'visible' && refreshCounts(), POLL_MS);
    const onFocus = () => refreshCounts();
    window.addEventListener('focus', onFocus);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [active, refresh, refreshCounts]);

  const markRead = useCallback(async (id: string) => {
    const target = notifications.find(n => n.id === id);
    if (!target || target.read) return;
    await notificationsApi.markRead(id);
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: true } : n)));
    setUnreadNotifications(c => Math.max(0, c - 1));
    lastCount.current = Math.max(0, lastCount.current - 1);
  }, [notifications]);

  const markAllRead = useCallback(async () => {
    await notificationsApi.markAllRead();
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadNotifications(0);
    lastCount.current = 0;
  }, []);

  const remove = useCallback(async (id: string) => {
    const target = notifications.find(n => n.id === id);
    await notificationsApi.remove(id);
    setNotifications(prev => prev.filter(n => n.id !== id));
    if (target && !target.read) {
      setUnreadNotifications(c => Math.max(0, c - 1));
      lastCount.current = Math.max(0, lastCount.current - 1);
    }
  }, [notifications]);

  const value = active
    ? { notifications, unreadNotifications, unreadMessages, loading, refresh, refreshCounts, markRead, markAllRead, remove }
    : { notifications: [], unreadNotifications: 0, unreadMessages: 0, loading: false, refresh, refreshCounts, markRead, markAllRead, remove };

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) throw new Error('useNotifications must be used within a NotificationsProvider');
  return context;
}
