import { useState } from 'react';
import { authApi } from '@/lib/api';
import AuthShell, { authButtonClass, authInputClass } from '../components/AuthShell';
import { getErrorMessage } from '../components/admin/format';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await authApi.forgotPassword(email.trim());
      setSent(true);
    } catch (cause) {
      setError(getErrorMessage(cause, 'Something went wrong. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <AuthShell title="Check your email" description={<>If <span className="text-white">{email.trim()}</span> has a TerraVest account, we have sent it a link to choose a new password.</>}>
        <ul className="text-sm text-white/50 space-y-2 list-disc pl-5">
          <li>The link works once and expires in 60 minutes.</li>
          <li>Nothing arrived after a few minutes? Check your spam folder, then try again.</li>
        </ul>
        <button onClick={() => setSent(false)} className="mt-6 text-sm text-[#8FB8A3] hover:underline">Use a different address</button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Reset your password" description="Enter the email you sign in with and we will send you a link to choose a new password.">
      <form onSubmit={submit} className="space-y-4">
        {error && <p role="alert" className="p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-sm text-red-300">{error}</p>}
        <div>
          <label htmlFor="forgot-email" className="block text-sm text-white/70 mb-2">Email address</label>
          <input id="forgot-email" type="email" required autoComplete="email" autoFocus value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className={authInputClass} />
        </div>
        <button type="submit" disabled={submitting} className={authButtonClass}>{submitting ? 'Sending…' : 'Send reset link'}</button>
      </form>
    </AuthShell>
  );
}
