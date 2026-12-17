import 'server-only';
import { db } from '../db';
import { env } from '../env';
import { formatDateTime, formatEUR } from '../format';
import { mailLayout, sendMail, escapeHtml as e } from '../mail';

async function load(id: string) {
  return db.reservation.findUniqueOrThrow({
    where: { id },
    include: { vehicle: { include: { brand: true } }, pickupLocation: true, returnLocation: true, insurance: true },
  });
}

export async function sendConfirmationMail(reservationId: string) {
  const r = await load(reservationId);
  const url = env().APP_URL;
  await sendMail({
    to: r.driverEmail,
    subject: `Réservation confirmée — ${r.reference}`,
    html: mailLayout(
      'Votre réservation est confirmée',
      `<p>Bonjour ${e(r.driverFirstName)},</p>
<p>Merci pour votre confiance. Votre <strong>${e(r.vehicle.brand.name)} ${e(r.vehicle.model)}</strong> vous attend.</p>
<table style="width:100%;font-size:14px;border-collapse:collapse;margin:16px 0">
<tr><td style="padding:6px 0;color:#6b6f77">Référence</td><td style="text-align:right"><strong>${e(r.reference)}</strong></td></tr>
<tr><td style="padding:6px 0;color:#6b6f77">Retrait</td><td style="text-align:right">${formatDateTime(r.startAt)}<br>${e(r.pickupLocation.name)}</td></tr>
<tr><td style="padding:6px 0;color:#6b6f77">Retour</td><td style="text-align:right">${formatDateTime(r.endAt)}<br>${e(r.returnLocation.name)}</td></tr>
<tr><td style="padding:6px 0;color:#6b6f77">Assurance</td><td style="text-align:right">${e(r.insurance.name)}</td></tr>
<tr><td style="padding:6px 0;color:#6b6f77">Total payé (TTC)</td><td style="text-align:right"><strong>${formatEUR(r.total)}</strong></td></tr></table>
<p>Pensez à présenter votre permis de conduire, une pièce d’identité et la carte utilisée pour la caution (${formatEUR(r.depositAmount)}).</p>
<p><a href="${url}/compte/reservations/${r.reference}" style="display:inline-block;background:#0E1115;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">Gérer ma réservation</a></p>
<p style="font-size:12px;color:#6b6f77">Mode démonstration : ce paiement a été effectué avec une carte de test.</p>`,
    ),
  });
}

export async function sendCancellationMail(reservationId: string, refund: number) {
  const r = await load(reservationId);
  await sendMail({
    to: r.driverEmail,
    subject: `Réservation annulée — ${r.reference}`,
    html: mailLayout(
      'Votre réservation a été annulée',
      `<p>Bonjour ${e(r.driverFirstName)},</p><p>La réservation <strong>${e(r.reference)}</strong> (${e(r.vehicle.brand.name)} ${e(r.vehicle.model)}) est annulée.</p>
<p>${refund > 0 ? `Un remboursement de <strong>${formatEUR(refund)}</strong> sera effectué sur votre moyen de paiement.` : 'Conformément à nos conditions, aucun remboursement n’est dû.'}</p>`,
    ),
  });
}

export async function sendResetMail(to: string, firstName: string, token: string) {
  const link = `${env().APP_URL}/reinitialiser-mot-de-passe/${token}`;
  await sendMail({
    to,
    subject: 'Réinitialisation de votre mot de passe',
    html: mailLayout(
      'Réinitialiser votre mot de passe',
      `<p>Bonjour ${e(firstName)},</p><p>Cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe. Ce lien est valable 1 heure.</p>
<p><a href="${link}" style="display:inline-block;background:#0E1115;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">Choisir un nouveau mot de passe</a></p>
<p style="font-size:12px;color:#6b6f77">Si vous n’êtes pas à l’origine de cette demande, ignorez ce message.</p>`,
    ),
  });
}
