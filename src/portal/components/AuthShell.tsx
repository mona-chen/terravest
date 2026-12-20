import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '@/components/BrandLogo';

/** Small centred layout for the sign-in helpers: forgot password, reset, confirm email. */
export default function AuthShell({ title, description, children, footer }: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <Link to="/portal/login" className="inline-flex mb-10" aria-label="TerraVest sign in">
          <BrandLogo tone="light" />
        </Link>
        <div className="bg-[#141414] border border-[#2A2A2A] rounded-2xl p-8">
          <h1 className="text-2xl font-semibold text-white mb-2">{title}</h1>
          {description && <div className="text-white/50 mb-6 leading-relaxed">{description}</div>}
          {children}
        </div>
        <div className="mt-6 text-center text-sm text-white/40">
          {footer ?? <Link to="/portal/login" className="text-[#8FB8A3] hover:underline">Back to sign in</Link>}
        </div>
      </div>
    </div>
  );
}

export const authInputClass =
  'w-full bg-[#0F0F0F] border border-[#2A2A2A] rounded-lg px-4 py-3 text-white placeholder-white/30 focus:border-[#8FB8A3] focus:outline-none transition-colors';

export const authButtonClass =
  'w-full bg-[#8FB8A3] text-[#0A0A0A] font-medium py-3 rounded-lg hover:bg-[#7BA391] disabled:opacity-50 disabled:cursor-not-allowed transition-colors';

let taken: { path: string; token: string } | null = null;

/**
 * Reads ?token= and removes it from the address bar, so it is not left in history
 * or sent as a referrer. Safe to call more than once (React development mode does).
 */
// eslint-disable-next-line react-refresh/only-export-components
export function takeTokenFromUrl() {
  const url = new URL(window.location.href);
  const token = url.searchParams.get('token');
  if (token) {
    taken = { path: url.pathname, token };
    url.searchParams.delete('token');
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    return token;
  }
  return taken?.path === url.pathname ? taken.token : '';
}
