import { useEffect, useState } from 'react';
import { adminApi } from '@/lib/api';
import type { InvestmentRequest } from '@/lib/api/types';

const money = (amount: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);

export default function InvestmentRequestsPage() {
  const [requests, setRequests] = useState<InvestmentRequest[]>([]);
  const [selected, setSelected] = useState<InvestmentRequest | null>(null);
  const [reference, setReference] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminApi.getInvestmentRequests().then(setRequests).catch(() => setError('Could not load investment requests.'));
  }, []);

  const review = async (status: 'CONTACTED' | 'DECLINED' | 'FUNDED') => {
    if (!selected) return;
    if (status === 'FUNDED' && reference.trim().length < 3) {
      setError('Enter the verified bank or ledger reference.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const updated = await adminApi.reviewInvestmentRequest(selected.id, {
        status,
        ...(status === 'FUNDED' ? { paymentReference: reference.trim() } : {}),
      });
      setRequests(prev => prev.map(item => item.id === updated.id ? { ...item, ...updated } : item));
      setSelected(null);
      setReference('');
    } catch (cause: unknown) {
      const response = typeof cause === 'object' && cause !== null && 'response' in cause
        ? (cause as { response?: { data?: { error?: { message?: string } } } }).response : undefined;
      setError(response?.data?.error?.message || 'Update failed. Refresh and try again.');
    } finally {
      setSaving(false);
    }
  };

  return <div className="space-y-6 p-1">
    <div>
      <h1 className="text-2xl font-semibold text-white">Investment requests</h1>
      <p className="text-white/60 mt-1">Review interest, contact the investor, and record cleared funds after independent bank verification.</p>
    </div>
    {error && <p role="alert" className="text-red-400">{error}</p>}
    <div className="overflow-x-auto bg-[#141414] border border-[#2A2A2A] rounded-xl">
      <table className="w-full text-sm text-left text-white/70">
        <thead className="text-white/50 border-b border-[#2A2A2A]"><tr>
          <th className="p-4">Investor</th><th className="p-4">Opportunity</th><th className="p-4">Amount</th><th className="p-4">Status</th><th className="p-4">Payment reference</th><th className="p-4">Action</th>
        </tr></thead>
        <tbody>{requests.map(item => <tr key={item.id} className="border-b border-[#2A2A2A]">
          <td className="p-4">{item.investor?.user?.name || item.investor?.email}<span className="block text-white/40">{item.investor?.email}</span></td>
          <td className="p-4">{item.opportunity?.title}</td>
          <td className="p-4">{money(item.amount)}</td>
          <td className="p-4">{item.status}</td>
          <td className="p-4">{item.paymentReference || '—'}</td>
          <td className="p-4">{['PENDING', 'CONTACTED'].includes(item.status) && <button onClick={() => { setSelected(item); setError(''); }} className="text-[#8FB8A3] hover:underline">Review</button>}</td>
        </tr>)}</tbody>
      </table>
      {requests.length === 0 && <p className="p-8 text-white/50">No investment requests yet.</p>}
    </div>
    {selected && <div role="dialog" aria-modal="true" aria-label="Review investment request" className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[#141414] border border-[#2A2A2A] rounded-xl p-6 space-y-4">
        <h2 className="text-xl text-white font-semibold">Review request</h2>
        <p className="text-white/70">{selected.investor?.email} · {selected.opportunity?.title} · {money(selected.amount)}</p>
        <p className="text-sm text-white/50">Contact the investor and complete eligibility checks before sending verified transfer instructions. Confirm funds only after matching the cleared bank transaction.</p>
        {selected.status === 'CONTACTED' && <label className="block text-white/70 text-sm">Bank or ledger reference
          <input value={reference} onChange={event => setReference(event.target.value)} maxLength={120} className="mt-2 w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg p-3 text-white" />
        </label>}
        <div className="flex flex-wrap gap-3">
          {selected.status === 'PENDING' && <button disabled={saving} onClick={() => review('CONTACTED')} className="px-4 py-2 bg-[#8FB8A3] text-black rounded-lg">Mark contacted</button>}
          {selected.status === 'CONTACTED' && <button disabled={saving} onClick={() => review('FUNDED')} className="px-4 py-2 bg-[#8FB8A3] text-black rounded-lg">Confirm cleared funds</button>}
          <button disabled={saving} onClick={() => review('DECLINED')} className="px-4 py-2 border border-red-500/40 text-red-400 rounded-lg">Close request</button>
          <button onClick={() => setSelected(null)} className="px-4 py-2 border border-[#2A2A2A] text-white rounded-lg">Cancel</button>
        </div>
      </div>
    </div>}
  </div>;
}
