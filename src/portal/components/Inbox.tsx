import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, MessageSquarePlus, Search, Send } from 'lucide-react';
import { conversationsApi, type ConversationSummary, type ConversationThread } from '@/lib/api/communication.api';
import { useNotifications } from '../contexts/NotificationsContext';
import { Alert, Button, Card, EmptyState, Field, Modal, PageHeader, Spinner } from './admin/ui';
import { formatDate, getErrorMessage, inputClass } from './admin/format';

export interface InvestorOption { id: string; label: string }

const timeLabel = (iso: string) => {
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    : formatDate(iso);
};

/**
 * Two-pane inbox. Investors talk to "the TerraVest team"; admins see every
 * investor's conversations and can start one with any investor.
 */
export default function Inbox({ role, investors = [] }: { role: 'ADMIN' | 'INVESTOR'; investors?: InvestorOption[] }) {
  const api = useMemo(() => conversationsApi(role), [role]);
  const { refreshCounts } = useNotifications();
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('c');
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [thread, setThread] = useState<ConversationThread | null>(null);
  const [loading, setLoading] = useState(true);
  const [threadLoading, setThreadLoading] = useState(false);
  const [error, setError] = useState('');
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [composing, setComposing] = useState(false);
  const [query, setQuery] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  const loadList = useCallback(async () => {
    try {
      setConversations(await api.list());
    } catch (cause) {
      setError(getErrorMessage(cause, 'Could not load conversations.'));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    const t = setTimeout(loadList, 0);
    return () => clearTimeout(t);
  }, [loadList]);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      setThreadLoading(true);
      try {
        const data = await api.get(selectedId);
        if (cancelled) return;
        setThread(data);
        setConversations(prev => prev.map(c => (c.id === selectedId ? { ...c, unread: 0 } : c)));
        refreshCounts();
      } catch (cause) {
        if (!cancelled) setError(getErrorMessage(cause, 'Could not open this conversation.'));
      } finally {
        if (!cancelled) setThreadLoading(false);
      }
    }, 0);
    return () => { cancelled = true; clearTimeout(t); };
  }, [api, selectedId, refreshCounts]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [thread?.messages.length]);

  const select = (id: string | null) => {
    setError('');
    setReply('');
    if (!id) setThread(null);
    setParams(id ? { c: id } : {}, { replace: false });
  };

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!thread || !reply.trim()) return;
    setSending(true);
    setError('');
    try {
      const message = await api.reply(thread.id, reply.trim());
      setThread({ ...thread, messages: [...thread.messages, message] });
      setConversations(prev => {
        const updated = prev.map(c => (c.id === thread.id ? { ...c, lastMessageAt: message.createdAt, lastMessage: { content: message.content, fromTeam: message.fromTeam, sender: message.sender, createdAt: message.createdAt } } : c));
        return updated.sort((a, b) => +new Date(b.lastMessageAt) - +new Date(a.lastMessageAt));
      });
      setReply('');
    } catch (cause) {
      setError(getErrorMessage(cause, 'Your message was not sent. Try again.'));
    } finally {
      setSending(false);
    }
  };

  const filtered = conversations.filter(c =>
    `${c.subject} ${c.investor.name ?? ''} ${c.investor.email}`.toLowerCase().includes(query.toLowerCase())
  );
  const counterpart = (c: { investor: ConversationSummary['investor'] }) => (role === 'ADMIN' ? c.investor.name || c.investor.email : 'TerraVest team');

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader
        title="Messages"
        description={role === 'ADMIN' ? 'Conversations with investors. Any admin can reply.' : 'Write to the TerraVest team. We usually reply within one business day.'}
        actions={<Button onClick={() => setComposing(true)}><MessageSquarePlus className="w-4 h-4" /> New message</Button>}
      />
      {error && <Alert>{error}</Alert>}

      <Card className="grid md:grid-cols-[320px_1fr] min-h-[560px] overflow-hidden">
        {/* Conversation list */}
        <div className={`border-r border-[#2A2A2A] flex flex-col ${selectedId ? 'hidden md:flex' : 'flex'}`}>
          <div className="p-3 border-b border-[#2A2A2A]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search" aria-label="Search conversations" className={`${inputClass} pl-9 py-2`} />
            </div>
          </div>
          <ul className="flex-1 overflow-y-auto">
            {filtered.length === 0 && <li><EmptyState title="No conversations" description={role === 'INVESTOR' ? 'Start one with “New message”.' : undefined} /></li>}
            {filtered.map(c => (
              <li key={c.id}>
                <button onClick={() => select(c.id)} className={`w-full text-left p-4 border-b border-[#2A2A2A] transition-colors ${c.id === selectedId ? 'bg-[#8FB8A3]/10' : 'hover:bg-white/[0.03]'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`truncate text-sm ${c.unread ? 'text-white font-semibold' : 'text-white/80'}`}>{counterpart(c)}</span>
                    <span className="text-xs text-white/40 shrink-0">{timeLabel(c.lastMessageAt)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <span className={`truncate text-sm ${c.unread ? 'text-white' : 'text-white/60'}`}>{c.subject}</span>
                    {c.unread > 0 && <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#8FB8A3] text-black text-xs font-semibold flex items-center justify-center">{c.unread}</span>}
                  </div>
                  {c.lastMessage && <p className="text-xs text-white/40 truncate mt-1">{c.lastMessage.fromTeam === (role === 'ADMIN') ? 'You: ' : ''}{c.lastMessage.content}</p>}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Thread */}
        <div className={`flex flex-col ${selectedId ? 'flex' : 'hidden md:flex'}`}>
          {!selectedId ? (
            <div className="flex-1 flex items-center justify-center"><EmptyState title="Select a conversation" description="Or start a new one." /></div>
          ) : threadLoading && !thread ? <Spinner /> : thread && (
            <>
              <div className="p-4 border-b border-[#2A2A2A] flex items-center gap-3">
                <button onClick={() => select(null)} className="md:hidden text-white/60" aria-label="Back to conversations"><ArrowLeft className="w-5 h-5" /></button>
                <div className="min-w-0">
                  <h2 className="text-white font-medium truncate">{thread.subject}</h2>
                  <p className="text-xs text-white/40">{role === 'ADMIN' ? `${thread.investor.name ?? ''} · ${thread.investor.email}` : 'TerraVest team'}</p>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[480px]">
                {thread.messages.map(m => {
                  const mine = m.fromTeam === (role === 'ADMIN');
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${mine ? 'bg-[#8FB8A3] text-black rounded-br-sm' : 'bg-[#1F1F1F] text-white rounded-bl-sm'}`}>
                        {!mine && <p className="text-xs opacity-60 mb-0.5">{m.fromTeam ? (role === 'ADMIN' ? m.sender.name || m.sender.email : 'TerraVest team') : m.sender.name || m.sender.email}</p>}
                        {mine && role === 'ADMIN' && <p className="text-xs opacity-60 mb-0.5">{m.sender.name || m.sender.email}</p>}
                        <p className="text-sm whitespace-pre-wrap break-words">{m.content}</p>
                        <p className={`text-[10px] mt-1 ${mine ? 'text-black/50' : 'text-white/40'}`}>{timeLabel(m.createdAt)}{mine && m.read ? ' · Read' : ''}</p>
                      </div>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>
              <form onSubmit={send} className="p-3 border-t border-[#2A2A2A] flex gap-2 items-end">
                <textarea
                  value={reply}
                  onChange={e => setReply(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send(e); }}
                  rows={2}
                  maxLength={10000}
                  placeholder="Write a reply… (Ctrl/⌘+Enter to send)"
                  aria-label="Reply"
                  className={`${inputClass} resize-none`}
                />
                <Button type="submit" disabled={sending || !reply.trim()} aria-label="Send"><Send className="w-4 h-4" /></Button>
              </form>
            </>
          )}
        </div>
      </Card>

      {composing && (
        <ComposeModal
          role={role}
          investors={investors}
          onClose={() => setComposing(false)}
          onSent={created => {
            setComposing(false);
            setConversations(prev => [{
              id: created.id, subject: created.subject, investor: created.investor, createdAt: created.createdAt,
              lastMessageAt: created.messages[0]?.createdAt ?? created.createdAt, unread: 0,
              lastMessage: created.messages[0] ? { content: created.messages[0].content, fromTeam: created.messages[0].fromTeam, sender: created.messages[0].sender, createdAt: created.messages[0].createdAt } : null,
            }, ...prev]);
            setThread(created);
            select(created.id);
          }}
        />
      )}
    </div>
  );
}

function ComposeModal({ role, investors, onClose, onSent }: { role: 'ADMIN' | 'INVESTOR'; investors: InvestorOption[]; onClose: () => void; onSent: (t: ConversationThread) => void }) {
  const api = useMemo(() => conversationsApi(role), [role]);
  const [form, setForm] = useState({ investorId: '', subject: '', body: '' });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSending(true);
    setError('');
    try {
      onSent(await api.start({ subject: form.subject.trim(), body: form.body.trim(), ...(role === 'ADMIN' ? { investorId: form.investorId } : {}) }));
    } catch (cause) {
      setError(getErrorMessage(cause, 'Your message was not sent.'));
      setSending(false);
    }
  };

  return (
    <Modal title="New message" onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        {role === 'ADMIN' ? (
          <Field label="To">
            <select required value={form.investorId} onChange={e => setForm({ ...form, investorId: e.target.value })} className={inputClass}>
              <option value="">Select an investor</option>
              {investors.map(i => <option key={i.id} value={i.id}>{i.label}</option>)}
            </select>
          </Field>
        ) : <p className="text-sm text-white/50">To: TerraVest team</p>}
        <Field label="Subject"><input required minLength={2} maxLength={200} value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} className={inputClass} /></Field>
        <Field label="Message"><textarea required rows={6} maxLength={10000} value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} className={inputClass} /></Field>
        {role === 'INVESTOR' && <p className="text-xs text-white/40">Never send bank details, passwords or identity documents by message. The team will tell you how to provide them securely.</p>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={sending}><Send className="w-4 h-4" /> {sending ? 'Sending…' : 'Send'}</Button>
        </div>
      </form>
    </Modal>
  );
}
