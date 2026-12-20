import { apiClient } from './client';

export interface AppNotification {
  id: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR';
  title: string;
  message: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}

export interface UnreadSummary {
  notifications: number;
  messages: number;
}

export interface Participant {
  id: string;
  name: string | null;
  email: string;
}

export interface ConversationSummary {
  id: string;
  subject: string;
  investor: Participant;
  lastMessageAt: string;
  createdAt: string;
  unread: number;
  lastMessage: { content: string; fromTeam: boolean; sender: Participant; createdAt: string } | null;
}

export interface ThreadMessage {
  id: string;
  content: string;
  fromTeam: boolean;
  sender: Participant;
  read: boolean;
  createdAt: string;
}

export interface ConversationThread {
  id: string;
  subject: string;
  investor: Participant;
  createdAt: string;
  messages: ThreadMessage[];
}

export const notificationsApi = {
  list: () => apiClient.get<AppNotification[]>('/notifications'),
  unread: () => apiClient.get<UnreadSummary>('/notifications/unread'),
  markRead: (id: string) => apiClient.patch(`/notifications/${id}/read`, {}),
  markAllRead: () => apiClient.post('/notifications/read-all', {}),
  remove: (id: string) => apiClient.delete(`/notifications/${id}`),
};

/** Same inbox API for both sides; admins see every conversation. */
export function conversationsApi(role: 'ADMIN' | 'INVESTOR') {
  const base = role === 'ADMIN' ? '/admin/conversations' : '/portal/conversations';
  return {
    list: () => apiClient.get<ConversationSummary[]>(base),
    get: (id: string) => apiClient.get<ConversationThread>(`${base}/${id}`),
    start: (data: { subject: string; body: string; investorId?: string }) => apiClient.post<ConversationThread>(base, data),
    reply: (id: string, body: string) => apiClient.post<ThreadMessage>(`${base}/${id}/messages`, { body }),
  };
}
