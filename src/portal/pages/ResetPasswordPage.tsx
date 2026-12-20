import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { authApi } from '@/lib/api';
import AuthShell, { authButtonClass, authInputClass, takeTokenFromUrl } from '../components/AuthShell';
import { getErrorMessage } from '../components/admin/format';

export default function ResetPasswordPage() {
  const [token] = useState(takeTokenFromUrl);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  if (!token) {
    return (
      <AuthShell title="Link not valid" description="This page needs the link from your password reset email. Request a new one if it has expired.">
        <Link to="/portal/forgot-password" className={`${authButtonClass} block text-center`}>Request a new link</Link>
      </AuthShell>
    );
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (password.length < 8) { setError('Use at least 8 characters.'); return; }
    if (password !== confirm) { setError('The two passwords do not match.'); return; }
    setError('');
    setSubmitting(true);
    try {
      await authApi.resetPassword(token, password);
      navigate('/portal/login', { replace: true, state: { notice: 'Password updated. Sign in with your new password.' } });
    } catch (cause) {
      setError(getErrorMessage(cause, 'The password could not be reset.'));
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Choose a new password" description="Resetting your password signs you out on every device.">
      <form onSubmit={submit} className="space-y-4">
        {error && (
          <div role="alert" className="p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-sm text-red-300">
            {error}{' '}
            {/expired|invalid/i.test(error) && <Link to="/portal/forgot-password" className="underline">Request a new link</Link>}
          </div>
        )}
        <div>
          <label htmlFor="reset-password" className="block text-sm text-white/70 mb-2">New password</label>
          <div className="relative">
            <input id="reset-password" type={show ? 'text' : 'password'} required minLength={8} autoComplete="new-password" autoFocus value={password} onChange={e => setPassword(e.target.value)} className={`${authInputClass} pr-12`} />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70">
              {show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
          <p className="text-xs text-white/40 mt-1.5">At least 8 characters. A short phrase is easier to remember and harder to guess.</p>
        </div>
        <div>
          <label htmlFor="reset-confirm" className="block text-sm text-white/70 mb-2">Confirm new password</label>
          <input id="reset-confirm" type={show ? 'text' : 'password'} required minLength={8} autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} className={authInputClass} />
        </div>
        <button type="submit" disabled={submitting} className={authButtonClass}>{submitting ? 'Saving…' : 'Set new password'}</button>
      </form>
    </AuthShell>
  );
}
