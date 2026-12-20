import { useEffect, useState } from 'react';
import { adminApi, type AdminCapitalCall, type AdminUser } from '@/lib/api/admin.api';

const money = (amount: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);

export default function AdminCapitalCallsPage() {
  const [calls, setCalls] = useState<AdminCapitalCall[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<AdminCapitalCall | null>(null);
  const [reference, setReference] = useState('');
  const [form, setForm] = useState({ investorId: '', title: '', description: '', amount: '', dueDate: '' });

  useEffect(() => {
    Promise.all([adminApi.getCapitalCalls(), adminApi.getUsers()])
      .then(([callsData, usersData]) => { setCalls(callsData); setUsers(usersData); })
      .catch(() => setError('Could not load capital calls.'));
  }, []);

  const createCall = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      const created = await adminApi.createCapitalCall({ ...form, amount: Number(form.amount), dueDate: new Date(form.dueDate).toISOString() });
      const user = users.find(item => item.investors?.[0]?.id === form.investorId);
      setCalls(prev => [{ ...created, investor: { email: user?.email || '', user: { name: user?.name || null } } }, ...prev]);
      setForm({ investorId: '', title: '', description: '', amount: '', dueDate: '' });
    } catch (cause: unknown) {
      setError(getError(cause));
    } finally {
      setSaving(false);
    }
  };

  const confirmPaid = async () => {
    if (!selected) return;
    if (reference.trim().length < 3) { setError('Enter the verified bank or ledger reference.'); return; }
    setSaving(true);
    setError('');
    try {
      const updated = await adminApi.confirmCapitalCallPayment(selected.id, reference.trim());
      setCalls(prev => prev.map(item => item.id === updated.id ? { ...item, ...updated } : item));
      setSelected(null);
      setReference('');
    } catch (cause: unknown) {
      setError(getError(cause));
    } finally {
      setSaving(false);
    }
  };

  return <div className="space-y-6">
    <div><h1 className="text-2xl font-semibold text-white">Capital calls</h1><p className="text-white/60 mt-1">Issue calls and reconcile cleared transfers manually. No online payment is collected here.</p></div>
    {error && <p role="alert" className="text-red-400">{error}</p>}
    <form onSubmit={createCall} className="bg-[#141414] border border-[#2A2A2A] rounded-xl p-5 space-y-4">
      <h2 className="text-lg font-medium text-white">Create capital call</h2>
      <p className="text-sm text-white/50">Confirm the investor’s eligibility and call terms offline before creating the record. The investor can see the call in their portal.</p>
      <div className="grid md:grid-cols-2 gap-3">
        <select required aria-label="Investor" value={form.investorId} onChange={event => setForm({ ...form, investorId: event.target.value })} className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg p-3 text-white">
          <option value="">Select investor</option>
          {users.filter(user => user.role === 'INVESTOR' && user.investors?.[0]).map(user => <option key={user.id} value={user.investors![0].id}>{user.name || user.email} ({user.email})</option>)}
        </select>
        <input required minLength={3} maxLength={160} value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} placeholder="Call title" className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg p-3 text-white" />
        <input required type="number" min="0.01" step="0.01" value={form.amount} onChange={event => setForm({ ...form, amount: event.target.value })} placeholder="Amount (USD)" className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg p-3 text-white" />
        <input required type="datetime-local" aria-label="Due date" value={form.dueDate} onChange={event => setForm({ ...form, dueDate: event.target.value })} className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg p-3 text-white" />
      </div>
      <textarea maxLength={2000} value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} placeholder="Description" className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg p-3 text-white" />
      <button disabled={saving} className="px-4 py-2 bg-[#8FB8A3] text-black rounded-lg disabled:opacity-50">Create call</button>
    </form>
    <div className="overflow-x-auto bg-[#141414] border border-[#2A2A2A] rounded-xl">
      <table className="w-full text-sm text-left text-white/70"><thead className="text-white/50 border-b border-[#2A2A2A]"><tr><th className="p-4">Investor</th><th className="p-4">Call</th><th className="p-4">Amount</th><th className="p-4">Due</th><th className="p-4">Status</th><th className="p-4">Reference</th><th className="p-4">Action</th></tr></thead>
        <tbody>{calls.map(call => <tr key={call.id} className="border-b border-[#2A2A2A]"><td className="p-4">{call.investor?.user?.name || call.investor?.email}</td><td className="p-4">{call.title}</td><td className="p-4">{money(call.amount)}</td><td className="p-4">{new Date(call.dueDate).toLocaleDateString()}</td><td className="p-4">{call.status}</td><td className="p-4">{call.paymentReference || '—'}</td><td className="p-4">{call.status === 'PENDING' && <button onClick={() => setSelected(call)} className="text-[#8FB8A3] hover:underline">Confirm payment</button>}</td></tr>)}</tbody>
      </table>{calls.length === 0 && <p className="p-8 text-white/50">No capital calls yet.</p>}
    </div>
    {selected && <div role="dialog" aria-modal="true" aria-label="Confirm capital call payment" className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"><div className="w-full max-w-md bg-[#141414] border border-[#2A2A2A] rounded-xl p-6 space-y-4"><h2 className="text-xl font-semibold text-white">Confirm cleared funds</h2><p className="text-white/60">{selected.title} · {money(selected.amount)}</p><p className="text-sm text-white/50">Match the exact investor, amount, and bank transaction before confirming.</p><input aria-label="Payment reference" value={reference} onChange={event => setReference(event.target.value)} maxLength={120} placeholder="Bank or ledger reference" className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg p-3 text-white" /><div className="flex gap-3"><button disabled={saving} onClick={confirmPaid} className="px-4 py-2 bg-[#8FB8A3] text-black rounded-lg">Confirm</button><button onClick={() => setSelected(null)} className="px-4 py-2 border border-[#2A2A2A] text-white rounded-lg">Cancel</button></div></div></div>}
  </div>;
}

function getError(cause: unknown): string {
  if (typeof cause === 'object' && cause !== null && 'response' in cause) {
    const response = (cause as { response?: { data?: { error?: { message?: string } } } }).response;
    if (response?.data?.error?.message) return response.data.error.message;
  }
  return 'The request failed. Please refresh and try again.';
}
