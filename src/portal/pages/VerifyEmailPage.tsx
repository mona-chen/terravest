import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import { authApi } from '@/lib/api';
import AuthShell, { authButtonClass, authInputClass, takeTokenFromUrl } from '../components/AuthShell';
import { getErrorMessage } from '../components/admin/format';

// One request per token, even when React runs effects twice in development.
const attempts = new Map<string, Promise<string>>();
function verifyOnce(token: string) {
  if (!attempts.has(token)) attempts.set(token, authApi.verifyEmail(token).then(r => r.message));
  return attempts.get(token)!;
}

export default function VerifyEmailPage() {
  const [token] = useState(takeTokenFromUrl);
  const [state, setState] = useState<{ status: 'working' | 'done' | 'failed'; message: string }>(
    token ? { status: 'working', message: '' } : { status: 'failed', message: 'This page needs the link from your confirmation email.' }
  );

  useEffect(() => {
    if (!token) return;
    let active = true;
    verifyOnce(token)
      .then(message => { if (active) setState({ status: 'done', message }); })
      .catch(cause => { if (active) setState({ status: 'failed', message: getErrorMessage(cause, 'This confirmation link is invalid or has expired.') }); });
    return () => { active = false; };
  }, [token]);

  if (state.status === 'working') {
    return <AuthShell title="Confirming your email…"><div className="h-1 bg-[#2A2A2A] rounded overflow-hidden"><div className="h-full w-1/3 bg-[#8FB8A3] animate-pulse" /></div></AuthShell>;
  }

  if (state.status === 'done') {
    return (
      <AuthShell title="Email confirmed">
        <div className="flex gap-3 items-start">
          <CheckCircle2 className="w-6 h-6 text-[#8FB8A3] shrink-0" />
          <p className="text-white/70 leading-relaxed">{state.message}</p>
        </div>
        <Link to="/portal/login" className={`${authButtonClass} block text-center mt-6`}>Go to sign in</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="We could not confirm your email">
      <div className="flex gap-3 items-start mb-6">
        <XCircle className="w-6 h-6 text-red-400 shrink-0" />
        <p className="text-white/70 leading-relaxed">{state.message}</p>
      </div>
      <ResendVerification />
    </AuthShell>
  );
}

export function ResendVerification({ initialEmail = '' }: { initialEmail?: string }) {
  const [email, setEmail] = useState(initialEmail);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSending(true);
    setError('');
    try {
      await authApi.resendVerification(email.trim());
      setMessage('If that address is waiting for confirmation, a new link is on its way. Earlier links no longer work.');
    } catch (cause) {
      setError(getErrorMessage(cause, 'Could not send a new link. Please try again.'));
    } finally {
      setSending(false);
    }
  };

  if (message) return <p role="status" className="text-sm text-[#8FB8A3]">{message}</p>;

  return (
    <form onSubmit={submit} className="space-y-3">
      <label htmlFor="resend-email" className="block text-sm text-white/70">Send a new confirmation link</label>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <input id="resend-email" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className={authInputClass} />
      <button type="submit" disabled={sending} className={authButtonClass}>{sending ? 'Sending…' : 'Send new link'}</button>
    </form>
  );
}
