import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

// Shared building blocks for admin screens, so every page looks and behaves the same.

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold text-white">{title}</h1>
        {description && <p className="text-white/50 mt-1 max-w-2xl">{description}</p>}
      </div>
      {actions && <div className="flex gap-2 flex-wrap">{actions}</div>}
    </div>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`bg-[#141414] border border-[#2A2A2A] rounded-xl ${className}`}>{children}</div>;
}

export function StatCard({ label, value, hint, accent = false }: { label: string; value: ReactNode; hint?: string; accent?: boolean }) {
  return (
    <Card className="p-5">
      <p className="text-white/50 text-sm mb-1">{label}</p>
      <p className={`text-xl font-semibold ${accent ? 'text-[#8FB8A3]' : 'text-white'}`}>{value}</p>
      {hint && <p className="text-xs text-white/40 mt-1">{hint}</p>}
    </Card>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-[#8FB8A3] text-black hover:bg-[#7BA391]',
  secondary: 'border border-[#2A2A2A] text-white hover:bg-[#1A1A1A]',
  danger: 'bg-red-500/15 text-red-300 border border-red-500/30 hover:bg-red-500/25',
  ghost: 'text-[#8FB8A3] hover:bg-[#8FB8A3]/10',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: 'sm' | 'md' }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
        size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-4 py-2 text-sm'
      } ${buttonVariants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Field({ label, hint, children, className = '' }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-sm text-white/60 mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-xs text-white/40 mt-1">{hint}</span>}
    </label>
  );
}

export function Modal({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-start sm:items-center justify-center p-4 overflow-y-auto" onMouseDown={event => event.target === event.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`w-full ${wide ? 'max-w-2xl' : 'max-w-md'} bg-[#141414] border border-[#2A2A2A] rounded-xl p-6 my-8`}>
        <div className="flex items-start justify-between mb-5">
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 text-white/40 hover:text-white rounded">
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Alert({ children, tone = 'error' }: { children: ReactNode; tone?: 'error' | 'success' | 'info' }) {
  const tones = {
    error: 'bg-red-500/10 border-red-500/30 text-red-300',
    success: 'bg-green-500/10 border-green-500/30 text-green-300',
    info: 'bg-[#8FB8A3]/10 border-[#8FB8A3]/30 text-[#B5D3C3]',
  };
  return <div role={tone === 'error' ? 'alert' : 'status'} className={`p-3 rounded-lg border text-sm ${tones[tone]}`}>{children}</div>;
}

const badgeTones: Record<string, string> = {
  OPEN: 'bg-green-500/15 text-green-400',
  ACTIVE: 'bg-green-500/15 text-green-400',
  APPROVED: 'bg-green-500/15 text-green-400',
  FUNDED: 'bg-green-500/15 text-green-400',
  PAID: 'bg-green-500/15 text-green-400',
  PUBLISHED: 'bg-green-500/15 text-green-400',
  PENDING: 'bg-yellow-500/15 text-yellow-400',
  CONTACTED: 'bg-blue-500/15 text-blue-300',
  DRAFT: 'bg-blue-500/15 text-blue-300',
  CLOSED: 'bg-white/10 text-white/60',
  EXITED: 'bg-white/10 text-white/60',
  RETIRED: 'bg-white/10 text-white/60',
  INACTIVE: 'bg-white/10 text-white/60',
  DECLINED: 'bg-red-500/15 text-red-300',
  REJECTED: 'bg-red-500/15 text-red-300',
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const text = label ?? status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, ' ');
  return <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${badgeTones[status] ?? 'bg-white/10 text-white/60'}`}>{text}</span>;
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="text-center py-14 px-6">
      <p className="text-white font-medium mb-1">{title}</p>
      {description && <p className="text-white/50 text-sm max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Spinner() {
  return (
    <div className="flex items-center justify-center h-64" aria-label="Loading">
      <div className="w-8 h-8 border-2 border-[#8FB8A3]/30 border-t-[#8FB8A3] rounded-full animate-spin" />
    </div>
  );
}
