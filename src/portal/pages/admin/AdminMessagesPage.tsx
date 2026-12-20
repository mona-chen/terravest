import { useEffect, useState } from 'react';
import { adminApi } from '@/lib/api/admin.api';
import Inbox, { type InvestorOption } from '../../components/Inbox';

export default function AdminMessagesPage() {
  const [investors, setInvestors] = useState<InvestorOption[]>([]);

  useEffect(() => {
    adminApi.getUsers()
      .then(users => setInvestors(users
        .filter(u => u.role === 'INVESTOR')
        .map(u => ({ id: u.id, label: `${u.name || u.email} (${u.email})` }))))
      .catch(() => setInvestors([]));
  }, []);

  return <Inbox role="ADMIN" investors={investors} />;
}
