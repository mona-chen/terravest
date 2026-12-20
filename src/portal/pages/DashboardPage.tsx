import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Banknote, CheckCircle2, Clock, MessageSquare, TrendingUp } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationsContext';
import { useData } from '../contexts/DataContext';
import { Card, Spinner, StatCard } from '../components/admin/ui';
import { formatDate, formatMoney } from '../components/admin/format';
import DocumentList from '../components/DocumentList';

const DAY = 24 * 60 * 60 * 1000;

type Todo = { key: string; tone: 'urgent' | 'action' | 'waiting'; title: string; detail: string; to: string };

export default function DashboardPage() {
  const { user } = useAuth();
  const { portfolio, documents, capitalCalls, investmentRequests, opportunities, isLoading } = useData();
  const { notifications, unreadMessages } = useNotifications();
  const [now] = useState(Date.now);

  if (isLoading.portfolio && portfolio.length === 0) return <Spinner />;

  const active = portfolio.filter(h => h.status === 'ACTIVE');
  const value = active.reduce((sum, h) => sum + h.value, 0);
  const cost = active.reduce((sum, h) => sum + h.shares * h.purchasePrice, 0);
  const change = value - cost;
  const changePct = cost > 0 ? (change / cost) * 100 : 0;
  const companies = new Set(active.map(h => h.company.id)).size;

  const todos: Todo[] = [];
  for (const call of capitalCalls.filter(c => c.status !== 'PAID')) {
    const due = new Date(call.dueDate).getTime();
    const overdue = due < now;
    todos.push({
      key: `call-${call.id}`,
      tone: overdue ? 'urgent' : due - now < 14 * DAY ? 'action' : 'waiting',
      title: `${overdue ? 'Overdue' : 'Pay'}: ${call.title}`,
      detail: `${formatMoney(call.amount)} ${overdue ? 'was due' : 'due'} ${formatDate(call.dueDate)}`,
      to: '/portal/capital-calls',
    });
  }
  for (const request of investmentRequests) {
    const name = request.opportunity?.title ?? 'Investment request';
    if (request.status === 'CONTACTED') {
      todos.push({ key: `req-${request.id}`, tone: 'action', title: `Send funds for ${name}`, detail: `${formatMoney(request.amount)} · use the payment details the team sent you`, to: '/portal/opportunities' });
    } else if (request.status === 'PENDING') {
      todos.push({ key: `req-${request.id}`, tone: 'waiting', title: `${name}: request received`, detail: `${formatMoney(request.amount)} · the team will contact you with next steps`, to: '/portal/opportunities' });
    }
  }
  if (unreadMessages > 0) {
    todos.push({ key: 'messages', tone: 'action', title: `${unreadMessages} unread ${unreadMessages === 1 ? 'message' : 'messages'} from the team`, detail: 'Read and reply in your inbox', to: '/portal/messages' });
  }
  const order = { urgent: 0, action: 1, waiting: 2 };
  todos.sort((a, b) => order[a.tone] - order[b.tone]);

  const openOpportunities = opportunities.filter(o => o.isAcceptingRequests).length;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-white">Welcome back, {user?.name?.split(' ')[0] || 'Investor'}</h1>
          <p className="text-white/50 mt-1">Your holdings, what needs your attention and the latest from TerraVest.</p>
        </div>
        {openOpportunities > 0 && (
          <Link to="/portal/opportunities" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#8FB8A3] text-[#0A0A0A] font-medium hover:bg-[#7BA391] transition-colors self-start">
            <TrendingUp className="w-4 h-4" /> {openOpportunities} open {openOpportunities === 1 ? 'opportunity' : 'opportunities'}
          </Link>
        )}
      </div>

      <section aria-labelledby="todo-heading">
        <h2 id="todo-heading" className="text-sm font-medium text-white/60 uppercase tracking-wide mb-3">To do</h2>
        {todos.length === 0 ? (
          <Card className="p-5 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#8FB8A3]" />
            <p className="text-white/70">Nothing needs your attention right now.</p>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 gap-3">
            {todos.map(todo => {
              const Icon = todo.tone === 'urgent' ? AlertTriangle : todo.key === 'messages' ? MessageSquare : todo.tone === 'waiting' ? Clock : Banknote;
              return (
                <Link key={todo.key} to={todo.to} className="group block rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8FB8A3]">
                  <Card className={`p-4 h-full flex items-start gap-3 transition-colors group-hover:border-[#8FB8A3]/50 ${todo.tone === 'urgent' ? 'border-red-500/40' : ''}`}>
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${todo.tone === 'urgent' ? 'bg-red-500/10' : todo.tone === 'waiting' ? 'bg-white/5' : 'bg-[#8FB8A3]/10'}`}>
                      <Icon className={`w-4 h-4 ${todo.tone === 'urgent' ? 'text-red-400' : todo.tone === 'waiting' ? 'text-white/50' : 'text-[#8FB8A3]'}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-white">{todo.title}</p>
                      <p className="text-sm text-white/50 mt-0.5">{todo.detail}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-white/30 group-hover:text-[#8FB8A3] mt-1 shrink-0" />
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section aria-labelledby="holdings-heading">
        <h2 id="holdings-heading" className="text-sm font-medium text-white/60 uppercase tracking-wide mb-3">Portfolio</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard label="Recorded value" value={formatMoney(value)} accent />
          <StatCard label="Purchase cost" value={formatMoney(cost)} />
          <StatCard
            label="Unrealized change"
            value={<span className={change > 0 ? 'text-[#8FB8A3]' : change < 0 ? 'text-red-400' : ''}>{change > 0 ? '+' : ''}{formatMoney(change)}</span>}
            hint={cost > 0 ? `${changePct > 0 ? '+' : ''}${changePct.toFixed(1)}% on cost` : undefined}
          />
          <StatCard label="Companies" value={companies} hint={`${active.length} ${active.length === 1 ? 'holding' : 'holdings'}`} />
        </div>
        <p className="text-xs text-white/40 mt-2">Values use the latest prices recorded by TerraVest. They are not a bank balance or an independent valuation, and requests still awaiting funds are not included.</p>
      </section>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <div className="flex justify-between gap-3 mb-4"><h2 className="text-lg font-medium text-white">Your holdings</h2><Link to="/portal/portfolio" className="text-sm text-[#8FB8A3] hover:underline">View all</Link></div>
          {active.length === 0 ? (
            <p className="text-sm text-white/40">No holdings yet. Once the team confirms your funds, your investment appears here.</p>
          ) : (
            <ul className="divide-y divide-[#2A2A2A]">
              {active.slice(0, 5).map(h => {
                const gain = h.value - h.shares * h.purchasePrice;
                return (
                  <li key={h.id}>
                    <Link to={`/portal/portfolio/${h.company.id}`} className="flex justify-between gap-4 py-3 text-sm hover:bg-white/[0.02] -mx-2 px-2 rounded">
                      <span className="text-white/80">{h.company.name}<span className="block text-xs text-white/40">{h.company.sector}</span></span>
                      <span className="text-right text-white">{formatMoney(h.value)}<span className={`block text-xs ${gain >= 0 ? 'text-[#8FB8A3]' : 'text-red-400'}`}>{gain >= 0 ? '+' : ''}{formatMoney(gain)}</span></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <Card className="p-5">
          <div className="flex justify-between gap-3 mb-4"><h2 className="text-lg font-medium text-white">Recent updates</h2><Link to="/portal/notifications" className="text-sm text-[#8FB8A3] hover:underline">View all</Link></div>
          {notifications.length === 0 ? (
            <p className="text-sm text-white/40">Updates from the team appear here.</p>
          ) : (
            <ul className="space-y-3">
              {notifications.slice(0, 5).map(item => (
                <li key={item.id} className="text-sm">
                  <p className={item.read ? 'text-white/70' : 'text-white'}>{!item.read && <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#8FB8A3] mr-2 align-middle" aria-label="Unread" />}{item.title}</p>
                  <p className="text-white/40">{item.message}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="p-5">
        <div className="flex justify-between gap-3 mb-4"><h2 className="text-lg font-medium text-white">Recent documents</h2><Link to="/portal/documents" className="text-sm text-[#8FB8A3] hover:underline">All documents</Link></div>
        <DocumentList documents={documents.slice(0, 5)} empty="Statements and reports appear here when the team shares them." showCompany />
      </Card>
    </div>
  );
}
