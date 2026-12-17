import type { ReactNode } from 'react';
import { requireUser } from '@/lib/auth/session';
import { AccountNav } from '@/components/account/account-nav';

export const metadata = { robots: { index: false } };

export default async function AccountLayout({ children }: { children: ReactNode }) {
  const user = await requireUser('/compte');
  return (
    <div className="container-x pt-28 pb-24">
      <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
        <AccountNav name={`${user.firstName} ${user.lastName}`} email={user.email} isAdmin={user.role === 'ADMIN'} />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
