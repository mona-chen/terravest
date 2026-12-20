import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
import type { CapitalCall } from '@/lib/api/types';
import { portalApi } from '@/lib/api/portal.api';
import { useData } from '../contexts/DataContext';
import { Card, Spinner, StatCard } from '../components/admin/ui';
import { formatDate, formatMoney } from '../components/admin/format';

type PaymentConfiguration = { contactEmail: string; contactPhone: string; settlementCurrency: string; instructions: string };
type View = 'outstanding' | 'paid' | 'all';

const isOverdue = (call: CapitalCall, now: number) => call.status === 'OVERDUE' || (call.status === 'PENDING' && new Date(call.dueDate).getTime() < now);

export default function CapitalCallsPage() {
  const { capitalCalls, isLoading } = useData();
  const [view, setView] = useState<View>('outstanding');
  const [open, setOpen] = useState<string | null>(null);
  const [payment, setPayment] = useState<PaymentConfiguration | null | undefined>(undefined);
  const [now] = useState(Date.now);

  useEffect(() => {
    portalApi.getPaymentConfiguration().then(setPayment).catch(() => setPayment(null));
  }, []);

  if (isLoading.capitalCalls && capitalCalls.length === 0) return <Spinner />;

  const outstanding = capitalCalls.filter(c => c.status !== 'PAID');
  const paid = capitalCalls.filter(c => c.status === 'PAID');
  const overdue = outstanding.filter(c => isOverdue(c, now));
  const sum = (list: CapitalCall[]) => list.reduce((total, c) => total + c.amount, 0);
  const shown = view === 'outstanding' ? outstanding : view === 'paid' ? [...paid].reverse() : capitalCalls;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-semibold text-white">Capital calls</h1>
        <p className="text-white/50 mt-1">Payments requested for your commitments. A call is marked paid once the team confirms cleared funds.</p>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        <StatCard label="Outstanding" value={formatMoney(sum(outstanding))} hint={`${outstanding.length} ${outstanding.length === 1 ? 'call' : 'calls'}`} accent />
        <StatCard label="Overdue" value={<span className={overdue.length ? 'text-red-400' : ''}>{formatMoney(sum(overdue))}</span>} hint={overdue.length ? `${overdue.length} past due date` : 'Nothing overdue'} />
        <StatCard label="Paid to date" value={formatMoney(sum(paid))} hint={`${paid.length} confirmed`} />
      </div>

      <div className="flex bg-[#141414] border border-[#2A2A2A] rounded-lg p-1 w-fit" role="group" aria-label="Show">
        {(['outstanding', 'paid', 'all'] as const).map(v => (
          <button key={v} onClick={() => setView(v)} aria-pressed={view === v}
            className={`px-4 py-1.5 rounded-md text-sm capitalize transition-colors ${view === v ? 'bg-[#2A2A2A] text-white' : 'text-white/50 hover:text-white'}`}>
            {v}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <Card className="p-10 text-center">
          <CheckCircle2 className="w-10 h-10 text-[#8FB8A3]/60 mx-auto mb-3" />
          <p className="text-white/70">{view === 'outstanding' ? 'You have no outstanding capital calls.' : view === 'paid' ? 'No paid capital calls yet.' : 'No capital calls yet.'}</p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {shown.map(call => {
            const late = isOverdue(call, now);
            const isPaid = call.status === 'PAID';
            const expanded = open === call.id;
            return (
              <li key={call.id}>
                <Card className={`overflow-hidden ${late ? 'border-red-500/40' : ''}`}>
                  <button onClick={() => setOpen(expanded ? null : call.id)} aria-expanded={expanded}
                    className="w-full text-left p-5 flex items-start gap-4 hover:bg-white/[0.02] transition-colors">
                    <span className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${isPaid ? 'bg-[#8FB8A3]/10' : late ? 'bg-red-500/10' : 'bg-amber-500/10'}`}>
                      {isPaid ? <CheckCircle2 className="w-5 h-5 text-[#8FB8A3]" /> : late ? <AlertTriangle className="w-5 h-5 text-red-400" /> : <Clock className="w-5 h-5 text-amber-300" />}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-white font-medium">{call.title}</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs ${isPaid ? 'bg-[#8FB8A3]/10 text-[#8FB8A3]' : late ? 'bg-red-500/10 text-red-300' : 'bg-amber-500/10 text-amber-300'}`}>
                          {isPaid ? 'Paid' : late ? 'Overdue' : 'Due'}
                        </span>
                      </span>
                      <span className="block text-sm text-white/50 mt-1">
                        {isPaid ? `Confirmed ${call.paidAt ? formatDate(call.paidAt) : ''}` : `${late ? 'Was due' : 'Due'} ${formatDate(call.dueDate)}`}
                      </span>
                    </span>
                    <span className="text-lg font-semibold text-white">{formatMoney(call.amount)}</span>
                  </button>
                  {expanded && (
                    <div className="px-5 pb-5 pt-1 border-t border-[#2A2A2A] space-y-4">
                      {call.description && <p className="text-sm text-white/70 pt-4 whitespace-pre-wrap">{call.description}</p>}
                      {isPaid ? (
                        <p className="text-sm text-white/60 pt-4">Payment reference: <span className="text-white font-mono">{call.paymentReference ?? 'recorded by the team'}</span></p>
                      ) : (
                        <PaymentInstructions payment={payment} />
                      )}
                    </div>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function PaymentInstructions({ payment }: { payment: PaymentConfiguration | null | undefined }) {
  if (payment === undefined) return <p className="text-sm text-white/50 pt-4">Loading payment instructions…</p>;
  return (
    <div className="pt-4 space-y-3">
      {payment ? (
        <div className="bg-[#1A1A1A] rounded-lg p-4 text-sm text-white/80 space-y-2">
          <p className="text-white font-medium">How to pay</p>
          <p className="whitespace-pre-wrap">{payment.instructions}</p>
          <p className="text-white/60">Settlement currency: {payment.settlementCurrency}</p>
          <p className="text-white/60">Verified contact: {payment.contactEmail}{payment.contactPhone ? ` · ${payment.contactPhone}` : ''}</p>
        </div>
      ) : (
        <p className="text-sm text-amber-200">Verified payment instructions have not been published yet. Please don't send funds; <Link to="/portal/messages" className="underline">message the team</Link> instead.</p>
      )}
      <p className="flex gap-2 text-xs text-white/50"><ShieldAlert className="w-4 h-4 shrink-0 text-amber-300" /> TerraVest never changes bank details by email. If you receive different details, confirm them with the team before paying.</p>
    </div>
  );
}
