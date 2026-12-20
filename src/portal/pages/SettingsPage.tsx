import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, KeyRound, Mail } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const card = 'bg-[#141414] border border-[#2A2A2A] rounded-xl p-6';
const input = 'mt-2 w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg p-3 text-white focus:border-[#8FB8A3] focus:outline-none';

export default function SettingsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  return (
    <div className="max-w-2xl space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-semibold text-white">Account settings</h1>
        <p className="text-white/50 mt-1">Your sign-in details and how we contact you</p>
      </div>

      <section className={card} aria-labelledby="account-heading">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-lg bg-[#8FB8A3]/10 flex items-center justify-center shrink-0"><Mail className="w-5 h-5 text-[#8FB8A3]" /></div>
          <div className="min-w-0">
            <h2 id="account-heading" className="text-white font-medium">Signed in as</h2>
            <p className="text-white/70 mt-1 break-all">{user?.email}</p>
            {!isAdmin && <Link to="/portal/profile" className="text-[#8FB8A3] text-sm mt-3 inline-block hover:underline">Edit profile</Link>}
          </div>
        </div>
      </section>

      <EmailPreference />
      <ChangePassword />
    </div>
  );
}

function EmailPreference() {
  const { user, updateProfile } = useAuth();
  const enabled = user?.emailNotifications !== false;
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const toggle = async () => {
    setSaving(true);
    setMessage('');
    setError('');
    const result = await updateProfile({ emailNotifications: !enabled });
    setSaving(false);
    if (result.success) setMessage(!enabled ? 'Email notifications are on.' : 'Email notifications are off.');
    else setError(result.error || 'Could not save your preference.');
  };

  return (
    <section className={card} aria-labelledby="email-pref-heading">
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-lg bg-[#8FB8A3]/10 flex items-center justify-center shrink-0"><Bell className="w-5 h-5 text-[#8FB8A3]" /></div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-4">
            <h2 id="email-pref-heading" className="text-white font-medium">Email notifications</h2>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label="Email notifications"
              disabled={saving}
              onClick={toggle}
              className={`relative w-11 h-6 rounded-full transition-colors shrink-0 disabled:opacity-50 ${enabled ? 'bg-[#8FB8A3]' : 'bg-[#2A2A2A]'}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${enabled ? 'translate-x-5' : ''}`} />
            </button>
          </div>
          <p className="text-sm text-white/50 mt-2">
            {user?.role === 'ADMIN'
              ? 'Email me when something needs the team: new registrations ready for review, investment requests and investor messages.'
              : 'Email me when something needs my attention: new messages, documents, capital calls, payment confirmations and changes to my requests.'}{' '}
            Everything also appears under Notifications in the portal.
          </p>
          <p className="text-xs text-white/40 mt-2">Security emails, such as password changes, are always sent.</p>
          {message && <p role="status" className="text-sm text-[#8FB8A3] mt-3">{message}</p>}
          {error && <p role="alert" className="text-sm text-red-400 mt-3">{error}</p>}
        </div>
      </div>
    </section>
  );
}

function ChangePassword() {
  const { changePassword } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setDone(false);
    if (newPassword.length < 8) { setError('Use at least 8 characters for the new password.'); return; }
    if (newPassword !== confirmPassword) { setError('The new passwords do not match.'); return; }
    setError('');
    setSaving(true);
    const result = await changePassword(currentPassword, newPassword);
    setSaving(false);
    if (result.success) {
      setDone(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } else {
      setError(result.error || 'Password could not be changed.');
    }
  };

  return (
    <form onSubmit={submit} className={`${card} space-y-4`} aria-labelledby="password-heading">
      <div className="flex items-start gap-4">
        <div className="w-10 h-10 rounded-lg bg-[#8FB8A3]/10 flex items-center justify-center shrink-0"><KeyRound className="w-5 h-5 text-[#8FB8A3]" /></div>
        <div>
          <h2 id="password-heading" className="text-white font-medium">Change password</h2>
          <p className="text-sm text-white/50 mt-1">You stay signed in here. Every other device is signed out, and we email you to confirm the change.</p>
        </div>
      </div>
      {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}
      {done && <p role="status" className="text-[#8FB8A3] text-sm">Password changed. Other devices have been signed out.</p>}
      <label className="block text-white/70 text-sm">Current password<input required type="password" autoComplete="current-password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} className={input} /></label>
      <label className="block text-white/70 text-sm">New password<input required type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={e => setNewPassword(e.target.value)} className={input} /></label>
      <label className="block text-white/70 text-sm">Confirm new password<input required type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className={input} /></label>
      <div className="flex items-center gap-4">
        <button disabled={saving} className="px-4 py-2 bg-[#8FB8A3] text-[#0A0A0A] font-medium rounded-lg hover:bg-[#7BA391] disabled:opacity-50 transition-colors">{saving ? 'Saving…' : 'Change password'}</button>
        <Link to="/portal/forgot-password" className="text-sm text-white/50 hover:text-white">Forgot your current password?</Link>
      </div>
    </form>
  );
}
