import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, CheckCheck, Trash2, Info, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { useNotifications } from '../contexts/NotificationsContext';
import type { AppNotification } from '@/lib/api/communication.api';
import { Alert, Button, Card, EmptyState, PageHeader, Spinner } from '../components/admin/ui';
import { formatDate } from '../components/admin/format';

const icons = {
  INFO: { Icon: Info, tone: 'text-[#8FB8A3] bg-[#8FB8A3]/10' },
  SUCCESS: { Icon: CheckCircle2, tone: 'text-green-400 bg-green-500/10' },
  WARNING: { Icon: AlertTriangle, tone: 'text-yellow-400 bg-yellow-500/10' },
  ERROR: { Icon: XCircle, tone: 'text-red-400 bg-red-500/10' },
} as const;

function relativeTime(iso: string) {
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days < 7 ? `${days} d ago` : formatDate(iso);
}

/** Used by both the investor portal and the admin console. */
export default function NotificationsPage() {
  const { notifications, unreadNotifications, loading, markRead, markAllRead, remove } = useNotifications();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const shown = filter === 'unread' ? notifications.filter(n => !n.read) : notifications;

  const run = async (action: () => Promise<void>) => {
    setError('');
    try {
      await action();
    } catch {
      setError('That did not save. Check your connection and try again.');
    }
  };

  const open = async (n: AppNotification) => {
    await run(() => markRead(n.id));
    if (n.link) navigate(n.link);
  };

  if (loading && notifications.length === 0) return <Spinner />;

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
      <PageHeader
        title="Notifications"
        description={unreadNotifications > 0 ? `${unreadNotifications} unread` : 'You are all caught up'}
        actions={unreadNotifications > 0 && <Button variant="secondary" onClick={() => run(markAllRead)}><CheckCheck className="w-4 h-4" /> Mark all read</Button>}
      />
      {error && <Alert>{error}</Alert>}

      <div className="flex gap-2" role="tablist">
        {(['all', 'unread'] as const).map(key => (
          <button
            key={key}
            role="tab"
            aria-selected={filter === key}
            onClick={() => setFilter(key)}
            className={`px-4 py-2 rounded-lg text-sm transition-colors ${filter === key ? 'bg-[#8FB8A3] text-black' : 'bg-[#1A1A1A] text-white/60 hover:text-white'}`}
          >
            {key === 'all' ? 'All' : `Unread${unreadNotifications ? ` (${unreadNotifications})` : ''}`}
          </button>
        ))}
      </div>

      <Card>
        {shown.length === 0 ? (
          <EmptyState title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'} description="Updates about your account, requests, payments and documents appear here." />
        ) : (
          <ul className="divide-y divide-[#2A2A2A]">
            {shown.map(n => {
              const { Icon, tone } = icons[n.type] ?? icons.INFO;
              return (
                <li key={n.id} className={`flex gap-4 p-4 group ${n.read ? '' : 'bg-[#8FB8A3]/[0.03]'}`}>
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${tone}`}><Icon className="w-4 h-4" /></div>
                  <button className="flex-1 text-left min-w-0" onClick={() => open(n)}>
                    <div className="flex items-center gap-2">
                      <p className={`truncate ${n.read ? 'text-white/70' : 'text-white font-medium'}`}>{n.title}</p>
                      {!n.read && <span className="w-2 h-2 rounded-full bg-[#8FB8A3] shrink-0" aria-label="Unread" />}
                    </div>
                    <p className="text-sm text-white/50 mt-0.5">{n.message}</p>
                    <p className="text-xs text-white/30 mt-1">{relativeTime(n.createdAt)}</p>
                  </button>
                  <div className="flex items-start gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                    {!n.read && <Button size="sm" variant="ghost" onClick={() => run(() => markRead(n.id))} aria-label="Mark as read" title="Mark as read"><Check className="w-4 h-4" /></Button>}
                    <Button size="sm" variant="ghost" onClick={() => run(() => remove(n.id))} aria-label="Delete notification" title="Delete"><Trash2 className="w-4 h-4" /></Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      {notifications.length === 0 && !loading && <p className="text-center text-xs text-white/30 flex items-center justify-center gap-1"><Bell className="w-3 h-3" /> New notifications appear automatically.</p>}
    </div>
  );
}
