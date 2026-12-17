import 'server-only';
import { redirect } from 'next/navigation';
import { getCurrentUser } from './session';

/** Les outils de développement exigent au minimum un utilisateur connecté. */
export async function requireAdminOrDev() {
  const user = await getCurrentUser();
  if (!user) redirect('/connexion?next=/dev/emails');
  return user;
}
