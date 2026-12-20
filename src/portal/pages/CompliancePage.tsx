import { Link } from 'react-router-dom';
import { CheckCircle2, Circle, Clock, XCircle } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { Card, Spinner } from '../components/admin/ui';
import { formatDate } from '../components/admin/format';

export default function CompliancePage() {
  const { compliance, isLoading } = useData();
  if (isLoading.compliance && !compliance) return <Spinner />;

  const status = compliance?.eligibilityStatus ?? 'PENDING';
  const steps = [
    {
      title: 'Email address confirmed',
      done: Boolean(compliance?.emailConfirmedAt),
      detail: compliance?.emailConfirmedAt ? `Confirmed ${formatDate(compliance.emailConfirmedAt)}` : 'Use the link in the email we sent you.',
    },
    {
      title: 'Eligibility and identity review',
      done: status === 'APPROVED',
      failed: status === 'REJECTED',
      detail: status === 'APPROVED'
        ? `Approved by the TerraVest team${compliance?.eligibilityReviewedAt ? ` on ${formatDate(compliance.eligibilityReviewedAt)}` : ''}.`
        : status === 'REJECTED'
          ? 'The team could not approve this account. Message them if your circumstances have changed.'
          : 'The team completes identity, eligibility and sanctions checks with you directly.',
    },
  ];

  return (
    <div className="space-y-6 max-w-3xl animate-fadeIn">
      <div>
        <h1 className="text-2xl font-semibold text-white">Compliance</h1>
        <p className="text-white/50 mt-1">Where your account stands with the checks TerraVest is required to carry out.</p>
      </div>

      <Card className="p-6">
        <ol className="space-y-5">
          {steps.map(step => (
            <li key={step.title} className="flex gap-4">
              {step.done ? <CheckCircle2 className="w-6 h-6 text-[#8FB8A3] shrink-0" />
                : step.failed ? <XCircle className="w-6 h-6 text-red-400 shrink-0" />
                : step.title.startsWith('Email') ? <Circle className="w-6 h-6 text-white/30 shrink-0" />
                : <Clock className="w-6 h-6 text-amber-300 shrink-0" />}
              <div>
                <p className="text-white">{step.title}</p>
                <p className="text-sm text-white/50 mt-0.5">{step.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <Card className="p-6 space-y-2">
        <h2 className="text-lg font-medium text-white">Keeping your details safe</h2>
        <p className="text-sm text-white/60">
          The portal does not collect identity documents. The team will contact you through a verified channel when checks are needed.
          Please do not send passports, IDs or bank statements in messages.
        </p>
        <p className="text-sm text-white/60">
          Questions? <Link to="/portal/messages" className="text-[#8FB8A3] hover:underline">Message the team</Link>.
        </p>
      </Card>
    </div>
  );
}
