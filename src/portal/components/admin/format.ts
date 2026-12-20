// Formatting and error helpers shared by admin screens.

export const inputClass =
  'w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-3 py-2.5 text-white placeholder-white/30 focus:border-[#8FB8A3] focus:outline-none transition-colors disabled:opacity-50';

export const formatMoney = (value: number | null | undefined, compact = false) =>
  value == null
    ? '—'
    : new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        notation: compact ? 'compact' : 'standard',
        maximumFractionDigits: compact ? 1 : 2,
      }).format(value);

export const formatDate = (value: string | null | undefined, withTime = false) =>
  value
    ? new Date(value).toLocaleString('en-US', withTime
        ? { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }
        : { month: 'short', day: 'numeric', year: 'numeric' })
    : '—';

export function getErrorMessage(cause: unknown, fallback = 'The request failed. Please refresh and try again.'): string {
  if (typeof cause === 'object' && cause !== null && 'response' in cause) {
    const response = (cause as { response?: { data?: { error?: { message?: string } | string } } }).response;
    const error = response?.data?.error;
    if (typeof error === 'string') return error;
    if (error?.message) return error.message;
  }
  return fallback;
}
