import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, ArrowRight, Banknote, CheckCircle2, FileText, Mail, MessageSquare, RefreshCw, UserCheck,
} from 'lucide-react';
import { adminApi, type AdminDashboardData } from '@/lib/api';
import { Alert, Button, Card, EmptyState, PageHeader, Spinner, StatCard } from '../../components/admin/ui';
import { formatDate, formatMoney, getErrorMessage } from '../../components/admin/format';
import { describeAction } from '../../components/admin/auditLabels';

type Task = {
  key: string;
  icon: typeof UserCheck;
  count: number;
  title: string;
  detail: string;
  to: string;
  urgent?: boolean;
};

function buildTasks(a: AdminDashboardData['attention']): Task[] {
  const tasks: Task[] = [
    {
      key: 'registrations', icon: UserCheck, count: a.registrationsToReview, to: '/portal/admin/users',
      title: a.registrationsToReview === 1 ? 'Registration to review' : 'Registrations to review',
      detail: a.registrationsUnconfirmed ? `${a.registrationsUnconfirmed} more waiting to confirm their email` : 'Email confirmed, waiting for an eligibility review',
    },
    {
      key: 'new-requests', icon: FileText, count: a.newRequests.count, to: '/portal/admin/investment-requests',
      title: a.newRequests.count === 1 ? 'New investment request' : 'New investment requests',
      detail: `${formatMoney(a.newRequests.amount)} requested, not yet contacted`,
    },
    {
      key: 'awaiting-funds', icon: Banknote, count: a.awaitingFunds.count, to: '/portal/admin/investment-requests',
      title: 'Waiting for funds',
      detail: `${formatMoney(a.awaitingFunds.amount)} contacted, record cleared funds when received`,
    },
    {
      key: 'capital-calls', icon: Banknote, count: a.capitalCallsOutstanding.count, to: '/portal/admin/capital-calls',
      urgent: a.capitalCallsOutstanding.overdue > 0,
      title: a.capitalCallsOutstanding.count === 1 ? 'Capital call outstanding' : 'Capital calls outstanding',
      detail: a.capitalCallsOutstanding.overdue
        ? `${a.capitalCallsOutstanding.overdue} overdue · ${formatMoney(a.capitalCallsOutstanding.amount)} unpaid`
        : `${formatMoney(a.capitalCallsOutstanding.amount)} unpaid, none overdue`,
    },
    {
      key: 'messages', icon: MessageSquare, count: a.unreadMessages.conversations, to: '/portal/admin/messages',
      title: a.unreadMessages.conversations === 1 ? 'Conversation needs a reply' : 'Conversations need a reply',
      detail: `${a.unreadMessages.messages} unread ${a.unreadMessages.messages === 1 ? 'message' : 'messages'} from investors`,
    },
  ];
  return tasks.filter(t => t.count > 0);
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const [now, setNow] = useState(Date.now);

  const fetchDashboard = useCallback(() => adminApi.getDashboard()
    .then(result => { setData(result); setError(''); setNow(Date.now()); })
    .catch(cause => setError(getErrorMessage(cause, 'Could not load the overview. Refresh to try again.'))), []);

  const load = () => {
    setRefreshing(true);
    fetchDashboard().finally(() => setRefreshing(false));
  };

  useEffect(() => {
    fetchDashboard();
    const onFocus = () => { if (document.visibilityState === 'visible') fetchDashboard(); };
    document.addEventListener('visibilitychange', onFocus);
    return () => document.removeEventListener('visibilitychange', onFocus);
  }, [fetchDashboard]);

  if (!data && !error) return <Spinner />;

  const tasks = data ? buildTasks(data.attention) : [];
  const email = data?.attention.email;

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader
        title="Overview"
        description="What needs the team today, and how capital is moving."
        actions={<Button variant="secondary" onClick={load} disabled={refreshing}><RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} /> Refresh</Button>}
      />
      {error && <Alert>{error}</Alert>}

      {email && (!email.configured || email.failed > 0 || email.stuck > 0) && (
        <Card className="p-4 border-amber-500/30 bg-amber-500/5">
          <div className="flex gap-3">
            <Mail className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="text-amber-200 font-medium">Email delivery needs attention</p>
              <p className="text-white/60 mt-1">
                {!email.configured
                  ? 'No mail server is configured, so investors are not receiving emails. Set the SMTP settings on the server (see the README).'
                  : [
                      email.failed ? `${email.failed} ${email.failed === 1 ? 'email' : 'emails'} could not be delivered after several attempts.` : '',
                      email.stuck ? `${email.stuck} ${email.stuck === 1 ? 'email has' : 'emails have'} been waiting more than 15 minutes.` : '',
                      'Run the email test on the server to check the mail settings.',
                    ].filter(Boolean).join(' ')}
              </p>
            </div>
          </div>
        </Card>
      )}

      {data && (
        <>
          <section aria-labelledby="attention-heading">
            <h2 id="attention-heading" className="text-sm font-medium text-white/60 uppercase tracking-wide mb-3">Needs attention</h2>
            {tasks.length === 0 ? (
              <Card className="p-5 flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#8FB8A3]" />
                <p className="text-white/70">You're all caught up. Nothing is waiting on the team.</p>
              </Card>
            ) : (
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {tasks.map(task => (
                  <Link key={task.key} to={task.to} className="group block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8FB8A3] rounded-xl">
                    <Card className={`p-5 h-full transition-colors group-hover:border-[#8FB8A3]/50 ${task.urgent ? 'border-red-500/40' : ''}`}>
                      <div className="flex items-start gap-4">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${task.urgent ? 'bg-red-500/10' : 'bg-[#8FB8A3]/10'}`}>
                          {task.urgent ? <AlertTriangle className="w-5 h-5 text-red-400" /> : <task.icon className="w-5 h-5 text-[#8FB8A3]" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-white"><span className="text-2xl font-semibold mr-2">{task.count}</span>{task.title}</p>
                          <p className="text-sm text-white/50 mt-1">{task.detail}</p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-white/30 group-hover:text-[#8FB8A3] mt-1 shrink-0" />
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="totals-heading">
            <h2 id="totals-heading" className="text-sm font-medium text-white/60 uppercase tracking-wide mb-3">Capital</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <StatCard label="Funded to date" value={formatMoney(data.totals.fundedTotal)} hint={`${data.totals.fundedCount} cleared ${data.totals.fundedCount === 1 ? 'investment' : 'investments'}`} accent />
              <StatCard label="Funded, last 30 days" value={formatMoney(data.totals.fundedLast30Days)} />
              <StatCard label="Recorded holding value" value={formatMoney(data.totals.recordedHoldingValue)} hint="At the latest recorded prices" />
              <StatCard label="Active investors" value={data.totals.activeInvestors} hint={`${data.totals.companies} portfolio ${data.totals.companies === 1 ? 'company' : 'companies'}`} />
            </div>
            <p className="text-xs text-white/40 mt-2">Holding value uses prices recorded in this portal. It is not reconciled AUM or an audited figure.</p>
          </section>

          <div className="grid lg:grid-cols-5 gap-4">
            <Card className="lg:col-span-3 p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-medium text-white">Open opportunities</h2>
                <Link to="/portal/admin/opportunities" className="text-sm text-[#8FB8A3] hover:underline">Manage</Link>
              </div>
              {data.openOpportunities.length === 0 ? (
                <EmptyState title="No open opportunities" description="Publish one to start taking investment requests." action={<Link to="/portal/admin/opportunities" className="text-[#8FB8A3] text-sm hover:underline">Go to opportunities</Link>} />
              ) : (
                <ul className="space-y-5">
                  {data.openOpportunities.map(o => <OpportunityProgress key={o.id} {...o} now={now} />)}
                </ul>
              )}
            </Card>

            <Card className="lg:col-span-2 p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-medium text-white">Recent activity</h2>
                <Link to="/portal/admin/audit-log" className="text-sm text-[#8FB8A3] hover:underline">Audit log</Link>
              </div>
              {data.recentActivity.length === 0 ? (
                <p className="text-sm text-white/50">Admin actions will appear here.</p>
              ) : (
                <ol className="space-y-3">
                  {data.recentActivity.map(entry => (
                    <li key={entry.id} className="text-sm">
                      <p className="text-white/80">{describeAction(entry.action)}</p>
                      <p className="text-xs text-white/40">{entry.actor} · {formatDate(entry.createdAt, true)}</p>
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function OpportunityProgress({ title, companyName, targetAmount, raisedAmount, closesAt, openRequests, now }: AdminDashboardData['openOpportunities'][number] & { now: number }) {
  const pct = targetAmount > 0 ? Math.min(100, (raisedAmount / targetAmount) * 100) : 0;
  const closingSoon = closesAt ? new Date(closesAt).getTime() - now < 7 * 24 * 60 * 60 * 1000 : false;
  const closed = closesAt ? new Date(closesAt).getTime() < now : false;
  let closing: ReactNode = 'No closing date';
  if (closesAt) closing = closed ? <span className="text-red-400">Closing date passed {formatDate(closesAt)}</span> : <span className={closingSoon ? 'text-amber-300' : ''}>Closes {formatDate(closesAt)}</span>;

  return (
    <li>
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-white truncate">{title} <span className="text-white/40 text-sm">· {companyName}</span></p>
        <p className="text-sm text-white/70 shrink-0">{formatMoney(raisedAmount, true)} <span className="text-white/40">of {formatMoney(targetAmount, true)}</span></p>
      </div>
      <div className="h-2 bg-[#2A2A2A] rounded-full mt-2 overflow-hidden" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={`${title} funded`}>
        <div className="h-full bg-[#8FB8A3] rounded-full" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-xs text-white/40 mt-1.5">{Math.round(pct)}% funded · {closing} · {openRequests} open {openRequests === 1 ? 'request' : 'requests'}</p>
    </li>
  );
}
