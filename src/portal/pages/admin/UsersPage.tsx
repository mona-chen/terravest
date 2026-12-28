import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminApi } from '@/lib/api';
import type { AdminUser } from '@/lib/api/admin.api';
import { getErrorMessage } from '../../components/admin/format';
import { 
  Search, 
  Filter, 
  Mail,
  CheckCircle2,
  XCircle,
  Clock,
} from 'lucide-react';

const roles = ['All', 'Investor', 'Admin'];
const statuses = ['All', 'Pending', 'Active', 'Inactive'];

export default function UsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  // The search box in the page header opens this page with ?search=…
  const [params, setParams] = useSearchParams();
  const searchQuery = params.get('search') ?? '';
  const setSearchQuery = (value: string) => setParams(value ? { search: value } : {}, { replace: true });
  const [selectedRole, setSelectedRole] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [actionError, setActionError] = useState('');
  const [reviewUser, setReviewUser] = useState<AdminUser | null>(null);
  const [evidenceReference, setEvidenceReference] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [attested, setAttested] = useState(false);
  const [reviewing, setReviewing] = useState(false);

  const submitReview = async (decision: 'APPROVED' | 'REJECTED') => {
    if (!reviewUser) return;
    setActionError('');
    setReviewing(true);
    try {
      const updated = await adminApi.reviewInvestorEligibility(reviewUser.id, { decision, evidenceReference, note: reviewNote, attested: true });
      setUsers(prev => prev.map(user => user.id === updated.id ? updated : user));
      setReviewUser(null);
      setEvidenceReference('');
      setReviewNote('');
      setAttested(false);
    } catch (cause) {
      setActionError(getErrorMessage(cause, 'Review could not be recorded. Check the evidence reference and try again.'));
    } finally { setReviewing(false); }
  };

  const updateStatuses = async (ids: string[], status: 'ACTIVE' | 'INACTIVE') => {
    setActionError('');
    try {
      const targets = users.filter(user => ids.includes(user.id) && user.role === 'INVESTOR');
      const updated = await Promise.all(targets.map(user => adminApi.updateUser(user.id, { status })));
      setUsers(prev => prev.map(user => updated.find(item => item.id === user.id) || user));
      setSelectedUsers([]);
    } catch {
      setActionError('Some accounts could not be updated. Refresh to see the current status.');
    }
  };

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const data = await adminApi.getUsers();
        setUsers(data);
      } catch (cause) {
        setActionError(getErrorMessage(cause, 'Users could not be loaded. Refresh the page to try again.'));
      } finally {
        setIsLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const filteredUsers = users.filter(user => {
    const name = user?.name || '';
    const email = user?.email || '';
    const matchesSearch = name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = selectedRole === 'All' || user.role?.toLowerCase() === selectedRole.toLowerCase();
    const matchesStatus = selectedStatus === 'All' || user.status?.toLowerCase() === selectedStatus.toLowerCase();
    return matchesSearch && matchesRole && matchesStatus;
  });

  const toggleUserSelection = (userId: string) => {
    setSelectedUsers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const selectAll = () => {
    if (selectedUsers.length === filteredUsers.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(filteredUsers.map(u => u.id));
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-8 h-8 border-2 border-[#8FB8A3]/30 border-t-[#8FB8A3] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white mb-1">Users</h1>
          <p className="text-white/50">Manage platform users and permissions</p>
        </div>
        <p className="text-sm text-white/50">New investors register through the portal and wait for approval.</p>
      </div>
      {actionError && <p role="alert" className="text-red-400">{actionError}</p>}

      <div className="bg-[#141414] border border-[#2A2A2A] rounded-xl p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search users..."
              className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg pl-12 pr-4 py-2.5 text-white placeholder-white/30 focus:border-[#8FB8A3] transition-colors"
            />
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border transition-colors ${
              showFilters 
                ? 'bg-[#8FB8A3]/10 border-[#8FB8A3] text-[#8FB8A3]' 
                : 'bg-[#1A1A1A] border-[#2A2A2A] text-white/70 hover:text-white'
            }`}
          >
            <Filter className="w-4 h-4" />
            <span className="text-sm">Filters</span>
          </button>
        </div>

        {showFilters && (
          <div className="mt-4 pt-4 border-t border-[#2A2A2A] grid sm:grid-cols-2 gap-4 animate-slideUp">
            <div>
              <label className="block text-sm text-white/50 mb-2">Role</label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-2.5 text-white focus:border-[#8FB8A3] transition-colors"
              >
                {roles.map(role => <option key={role} value={role}>{role}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-white/50 mb-2">Status</label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-2.5 text-white focus:border-[#8FB8A3] transition-colors"
              >
                {statuses.map(status => <option key={status} value={status}>{status}</option>)}
              </select>
            </div>
          </div>
        )}
      </div>

      {selectedUsers.length > 0 && (
        <div className="flex items-center gap-3 p-3 bg-[#8FB8A3]/10 border border-[#8FB8A3]/30 rounded-lg">
          <span className="text-sm text-[#8FB8A3]">{selectedUsers.length} selected</span>
          <div className="flex-1" />
          <button onClick={() => updateStatuses(selectedUsers, 'INACTIVE')} className="px-3 py-1.5 text-sm text-white/70 hover:text-white bg-[#1A1A1A] rounded-lg transition-colors">
            Deactivate
          </button>
        </div>
      )}

      <div className="bg-[#141414] border border-[#2A2A2A] rounded-xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[#2A2A2A]">
              <th className="py-4 px-6 text-left">
                <input 
                  type="checkbox" 
                  checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
                  onChange={selectAll}
                  className="w-4 h-4 rounded border-[#2A2A2A] bg-[#1A1A1A] text-[#8FB8A3] focus:ring-[#8FB8A3]"
                />
              </th>
              <th className="py-4 px-6 text-left text-sm font-medium text-white/50">User</th>
              <th className="py-4 px-6 text-left text-sm font-medium text-white/50">Contact</th>
              <th className="py-4 px-6 text-left text-sm font-medium text-white/50">Role</th>
              <th className="py-4 px-6 text-left text-sm font-medium text-white/50">Status</th>
              <th className="py-4 px-6"></th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map(user => (
              <tr key={user.id} className="border-b border-[#2A2A2A] hover:bg-[#1A1A1A] transition-colors">
                <td className="py-4 px-6">
                  <input 
                    type="checkbox" 
                    checked={selectedUsers.includes(user.id)}
                    onChange={() => toggleUserSelection(user.id)}
                    className="w-4 h-4 rounded border-[#2A2A2A] bg-[#1A1A1A] text-[#8FB8A3] focus:ring-[#8FB8A3]"
                  />
                </td>
                <td className="py-4 px-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#8FB8A3]/10 rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium text-[#8FB8A3]">
                        {(user.name || user.email || 'U').split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">{user.name || 'Unnamed'}</p>
                    </div>
                  </div>
                </td>
                <td className="py-4 px-6">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm text-white/70">
                      <Mail className="w-3.5 h-3.5" />
                      {user.email}
                    </div>
                  </div>
                </td>
                <td className="py-4 px-6">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                    user.role === 'ADMIN' ? 'bg-purple-500/10 text-purple-400' :
                    'bg-[#8FB8A3]/10 text-[#8FB8A3]'
                  }`}>
                    {user.role}
                  </span>
                </td>
                <td className="py-4 px-6">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                    user.status === 'ACTIVE' ? 'bg-green-500/10 text-green-400' :
                    user.status === 'PENDING' ? 'bg-amber-500/10 text-amber-300' :
                    'bg-red-500/10 text-red-400'
                  }`}>
                    {user.status === 'ACTIVE' ? <CheckCircle2 className="w-3 h-3" /> : user.status === 'PENDING' ? <Clock className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                    {user.status === 'PENDING' ? 'Awaiting review' : user.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                  </span>
                  {user.role === 'INVESTOR' && !user.emailVerifiedAt && (
                    <span className="block mt-1.5 text-xs text-white/40">Email not confirmed</span>
                  )}
                </td>
                <td className="py-4 px-6">
                  <div className="flex items-center gap-1">
                    {user.role === 'INVESTOR' && (user.status === 'ACTIVE'
                      ? <button onClick={() => updateStatuses([user.id], 'INACTIVE')} className="px-2 py-1 text-sm text-[#8FB8A3] hover:underline">Deactivate</button>
                      : <button onClick={() => setReviewUser(user)} className="px-2 py-1 text-sm text-[#8FB8A3] hover:underline">Review eligibility</button>)}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredUsers.length === 0 && (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-[#1A1A1A] rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-white/30" />
            </div>
            <h3 className="text-lg font-medium text-white mb-2">No users found</h3>
            <p className="text-white/50">Try adjusting your search or filters</p>
          </div>
        )}
      </div>

      {reviewUser && <div role="dialog" aria-modal="true" aria-label="Review investor eligibility" className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
        <div className="w-full max-w-lg bg-[#141414] border border-[#2A2A2A] rounded-xl p-6 space-y-4">
          <h2 className="text-xl font-semibold text-white">Manual eligibility review</h2>
          <p className="text-white/60">{reviewUser.name || reviewUser.email} · {reviewUser.email}</p>
          {!reviewUser.emailVerifiedAt && (
            <p role="note" className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/10 text-sm text-amber-200">
              This applicant has not confirmed their email address yet, so they can't be approved. You can still reject the application.
            </p>
          )}
          <p className="text-sm text-white/50">Complete identity, eligibility, and sanctions checks through your approved offline process. Enter the internal case reference; do not put identity documents or sensitive details here.</p>
          <label className="block text-sm text-white/70">Internal case reference
            <input value={evidenceReference} onChange={event => setEvidenceReference(event.target.value)} minLength={8} maxLength={160} className="mt-2 w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg p-3 text-white" />
          </label>
          <label className="block text-sm text-white/70">Review note
            <textarea value={reviewNote} onChange={event => setReviewNote(event.target.value)} maxLength={2000} className="mt-2 w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg p-3 text-white" />
          </label>
          <label className="flex items-start gap-2 text-sm text-white/70"><input type="checkbox" checked={attested} onChange={event => setAttested(event.target.checked)} className="mt-1" />I completed the required checks and recorded their evidence in the referenced case.</label>
          <div className="flex flex-wrap gap-3"><button disabled={reviewing || !attested || evidenceReference.trim().length < 8 || !reviewUser.emailVerifiedAt} onClick={() => submitReview('APPROVED')} className="px-4 py-2 bg-[#8FB8A3] text-black rounded-lg disabled:opacity-50">Approve and activate</button><button disabled={reviewing || !attested || evidenceReference.trim().length < 8} onClick={() => submitReview('REJECTED')} className="px-4 py-2 border border-red-500/40 text-red-400 rounded-lg disabled:opacity-50">Reject</button><button onClick={() => setReviewUser(null)} className="px-4 py-2 border border-[#2A2A2A] text-white rounded-lg">Cancel</button></div>
        </div>
      </div>}

    </div>
  );
}
