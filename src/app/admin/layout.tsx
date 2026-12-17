import type { ReactNode } from 'react';
import { requireAdmin } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { AdminNav } from '@/components/admin/admin-nav';

export const metadata = { title: { default: 'Administration', template: '%s · Admin ORVANE' }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  const newMessages = await db.contactMessage.count({ where: { status: 'NEW' } });
  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-ivory-100">
      <AdminNav newMessages={newMessages} />
      <div className="lg:pl-64"><div className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8 lg:py-10">{children}</div></div>
    </div>
  );
}
