import 'server-only';
import fs from 'node:fs/promises';
import path from 'node:path';

export type Mail = { to: string; subject: string; html: string };

const OUTBOX = path.join(process.cwd(), '.mail-outbox');

/**
 * Envoi d'e-mail — toute l'application passe par cette fonction.
 * - RESEND_API_KEY + MAIL_FROM définis : envoi réel via l'API Resend.
 * - Sinon, en local (ou MAIL_OUTBOX=true, utilisé par les tests E2E sur un build de prod) : écrit dans `.mail-outbox`.
 * - Sinon, en ligne : rien n'est envoyé (avertissement dans les journaux).
 */
export async function sendMail(mail: Mail) {
  const key = process.env.RESEND_API_KEY;
  if (key) {
    const from = process.env.MAIL_FROM;
    if (!from) throw new Error('MAIL_FROM est requis avec RESEND_API_KEY (ex. « ORVANE <reservations@votre-domaine.fr> »).');
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [mail.to], subject: mail.subject, html: mail.html }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Envoi d'e-mail refusé par Resend (${res.status}) : ${(await res.text()).slice(0, 300)}`);
    return;
  }
  if (process.env.NODE_ENV === 'production' && process.env.MAIL_OUTBOX !== 'true') {
    console.warn(`[mail] Aucun fournisseur configuré : e-mail « ${mail.subject} » non envoyé.`);
    return;
  }
  await fs.mkdir(OUTBOX, { recursive: true });
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  await fs.writeFile(path.join(OUTBOX, `${id}.json`), JSON.stringify({ id, ...mail, sentAt: new Date().toISOString() }));
}

export async function listMails() {
  try {
    const files = (await fs.readdir(OUTBOX)).filter((f) => f.endsWith('.json')).sort().reverse();
    return Promise.all(files.map(async (f) => JSON.parse(await fs.readFile(path.join(OUTBOX, f), 'utf8')) as Mail & { id: string; sentAt: string }));
  } catch {
    return [];
  }
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Gabarit HTML commun, aux couleurs de la marque. */
export function mailLayout(title: string, body: string) {
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#F5F2EC;font-family:Arial,Helvetica,sans-serif;color:#0E1115">
<div style="max-width:560px;margin:0 auto;padding:32px 16px">
<div style="letter-spacing:.32em;font-weight:700;font-size:18px;margin-bottom:24px">ORVANE</div>
<div style="background:#fff;border-radius:12px;padding:32px;border:1px solid #EAE5DA">
<h1 style="font-size:22px;margin:0 0 16px">${esc(title)}</h1>${body}</div>
<p style="font-size:12px;color:#6b6f77;margin-top:20px">ORVANE — Location de voitures premium · Vous recevez ce message car vous avez utilisé notre service.</p>
</div></body></html>`;
}
export { esc as escapeHtml };
