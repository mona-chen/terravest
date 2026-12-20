import { useEffect, useState } from 'react';
import { adminApi, type AdminUser, type PaymentConfiguration } from '@/lib/api/admin.api';
import { useAuth } from '../../contexts/AuthContext';

export default function PaymentSettingsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<PaymentConfiguration[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [form, setForm] = useState({ contactEmail: '', contactPhone: '', settlementCurrency: 'USD', instructions: '', paymentApproverId: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { Promise.all([adminApi.getPaymentConfigurations(), adminApi.getUsers()]).then(([settings, users]) => { setItems(settings); setAdmins(users.filter(user => user.role === 'ADMIN' && user.status === 'ACTIVE')); }).catch(() => setError('Could not load payment settings.')); }, []);

  const createDraft = async (event: React.FormEvent) => {
    event.preventDefault(); setError(''); setSaving(true);
    try {
      const created = await adminApi.createPaymentConfiguration(form);
      setItems(previous => [created, ...previous]);
      setForm({ contactEmail: '', contactPhone: '', settlementCurrency: 'USD', instructions: '', paymentApproverId: '' });
    } catch { setError('Draft could not be saved. Check all fields and try again.'); }
    finally { setSaving(false); }
  };

  const publish = async (id: string) => {
    setError(''); setSaving(true);
    try {
      const published = await adminApi.publishPaymentConfiguration(id);
      setItems(previous => previous.map(item => item.id === id ? { ...item, ...published } : item.status === 'PUBLISHED' ? { ...item, status: 'RETIRED' } : item));
    } catch { setError('Publication failed. A different administrator must verify the exact contact and transfer details.'); }
    finally { setSaving(false); }
  };

  return <div className="space-y-6">
    <div><h1 className="text-2xl font-semibold text-white">Payment settings</h1><p className="text-white/60 mt-1">Manage the verified contact and manual transfer instructions shown to investors. A second administrator must publish each version.</p></div>
    {error && <p role="alert" className="text-red-400">{error}</p>}
    <form onSubmit={createDraft} className="bg-[#141414] border border-[#2A2A2A] rounded-xl p-5 space-y-4">
      <h2 className="text-lg font-medium text-white">New draft</h2>
      <p className="text-sm text-white/50">Check these details against the official bank and contact records. A draft is hidden from investors.</p>
      <div className="grid md:grid-cols-2 gap-3">
        <label className="text-sm text-white/70">Official contact email<input required type="email" value={form.contactEmail} onChange={event => setForm({ ...form, contactEmail: event.target.value })} className="mt-2 w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg p-3 text-white" /></label>
        <label className="text-sm text-white/70">Official contact phone<input value={form.contactPhone} onChange={event => setForm({ ...form, contactPhone: event.target.value })} className="mt-2 w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg p-3 text-white" /></label>
        <label className="text-sm text-white/70">Settlement currency<input readOnly value="USD" className="mt-2 w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg p-3 text-white/60" /><span className="block text-xs text-white/40 mt-1">Other currencies require a conversion and reconciliation workflow.</span></label>
        <label className="text-sm text-white/70">Admin authorized to confirm payments<select required value={form.paymentApproverId} onChange={event => setForm({ ...form, paymentApproverId: event.target.value })} className="mt-2 w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg p-3 text-white"><option value="">Select administrator</option>{admins.map(admin => <option key={admin.id} value={admin.id}>{admin.name || admin.email} ({admin.email})</option>)}</select></label>
      </div>
      <label className="block text-sm text-white/70">Manual payment instructions<textarea required minLength={30} maxLength={3000} rows={7} value={form.instructions} onChange={event => setForm({ ...form, instructions: event.target.value })} className="mt-2 w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg p-3 text-white" /></label>
      <button disabled={saving} className="px-4 py-2 bg-[#8FB8A3] text-black rounded-lg disabled:opacity-50">Save draft</button>
    </form>
    <div className="space-y-3">{items.map(item => <article key={item.id} className="bg-[#141414] border border-[#2A2A2A] rounded-xl p-5 space-y-2">
      <div className="flex items-center justify-between"><h2 className="font-medium text-white">{item.status} · {item.settlementCurrency}</h2><span className="text-sm text-white/40">{new Date(item.createdAt).toLocaleString()}</span></div>
      <p className="text-sm text-white/60">{item.contactEmail}{item.contactPhone ? ` · ${item.contactPhone}` : ''}</p>
      <p className="text-sm text-white/70 whitespace-pre-wrap">{item.instructions}</p>
      <p className="text-xs text-white/40">Created by {item.createdBy?.email || item.createdById}{item.approvedById ? ` · Published by ${item.approvedBy?.email || item.approvedById}` : ''} · Payment approver: {item.paymentApprover?.email || item.paymentApproverId}</p>
      {item.status === 'DRAFT' && <button disabled={saving || item.createdById === user?.id} onClick={() => publish(item.id)} className="px-3 py-2 border border-[#8FB8A3] text-[#8FB8A3] rounded-lg disabled:opacity-40">Verify and publish</button>}
    </article>)}{items.length === 0 && <p className="text-white/50">No payment configuration has been published. Investor instructions remain unavailable.</p>}</div>
  </div>;
}
