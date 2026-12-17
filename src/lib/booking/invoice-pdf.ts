import 'server-only';
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { db } from '../db';
import { formatDate, formatDateTime, formatEUR, plain } from '../format';
import { VAT_RATE } from '../pricing';

const INK = rgb(0.055, 0.067, 0.082);
const MUTED = rgb(0.42, 0.44, 0.47);
const BRONZE = rgb(0.69, 0.51, 0.25);
const LINE = rgb(0.88, 0.86, 0.82);

const latin = (s: string) => plain(s).replace(/[^\u0020-\u00ff€]/g, '?');

/** Génère la facture PDF d'une réservation (null si aucune facture n'existe). */
export async function buildInvoicePdf(reference: string) {
  const r = await db.reservation.findUnique({
    where: { reference },
    include: {
      invoice: true, vehicle: { include: { brand: true } }, pickupLocation: true, returnLocation: true, insurance: true,
      promotion: true, extras: { include: { extra: true } }, payments: { orderBy: { createdAt: 'asc' } },
    },
  });
  if (!r || !r.invoice) return null;

  const pdf = await PDFDocument.create();
  pdf.setTitle(`Facture ${r.invoice.number}`);
  pdf.setAuthor('ORVANE');
  const page = pdf.addPage([595, 842]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const M = 48;
  let y = 842 - M;

  const text = (p: PDFPage, s: string, x: number, yy: number, f: PDFFont, size = 10, color = INK) =>
    p.drawText(latin(s), { x, y: yy, font: f, size, color });
  const right = (s: string, xRight: number, yy: number, f: PDFFont = font, size = 10, color = INK) =>
    text(page, s, xRight - f.widthOfTextAtSize(latin(s), size), yy, f, size, color);

  text(page, 'ORVANE', M, y - 14, bold, 20);
  page.drawRectangle({ x: M, y: y - 22, width: 36, height: 2, color: BRONZE });
  text(page, 'Location de voitures premium', M, y - 38, font, 9, MUTED);
  right('FACTURE', 595 - M, y - 14, bold, 16);
  right(r.invoice.number, 595 - M, y - 30, font, 10, MUTED);
  right(`Émise le ${formatDate(r.invoice.issuedAt)}`, 595 - M, y - 44, font, 9, MUTED);
  y -= 84;

  text(page, 'FACTURÉ À', M, y, bold, 8, MUTED);
  text(page, `${r.driverFirstName} ${r.driverLastName}`, M, y - 14, bold, 10);
  text(page, r.driverEmail, M, y - 27, font, 9, MUTED);
  text(page, r.driverPhone, M, y - 39, font, 9, MUTED);
  text(page, 'RÉSERVATION', 300, y, bold, 8, MUTED);
  text(page, r.reference, 300, y - 14, bold, 10);
  text(page, `${r.vehicle.brand.name} ${r.vehicle.model} — ${r.vehicle.plate}`, 300, y - 27, font, 9, MUTED);
  text(page, `Retrait : ${formatDateTime(r.startAt)} · ${r.pickupLocation.name}`, 300, y - 39, font, 9, MUTED);
  text(page, `Retour : ${formatDateTime(r.endAt)} · ${r.returnLocation.name}`, 300, y - 51, font, 9, MUTED);
  y -= 86;

  page.drawRectangle({ x: M, y: y - 6, width: 595 - 2 * M, height: 22, color: INK });
  text(page, 'Désignation', M + 10, y, bold, 9, rgb(1, 1, 1));
  right('Montant TTC', 595 - M - 10, y, bold, 9, rgb(1, 1, 1));
  y -= 26;

  const lines: [string, number][] = [
    [`Location ${r.vehicle.brand.name} ${r.vehicle.model} — ${r.days} jour${r.days > 1 ? 's' : ''}`, r.baseTotal],
    [`Assurance ${r.insurance.name}`, r.insuranceTotal],
    ...r.extras.map((e): [string, number] => [`${e.extra.name}${e.quantity > 1 ? ` × ${e.quantity}` : ''}`, e.total]),
  ];
  if (r.feesTotal) lines.push(['Frais (retour autre agence, jeune conducteur)', r.feesTotal]);
  if (r.discountTotal) lines.push([`Remises${r.promotion ? ` (code ${r.promotion.code})` : ''}`, -r.discountTotal]);
  for (const [label, amount] of lines) {
    text(page, label, M + 10, y, font, 10);
    right(formatEUR(amount), 595 - M - 10, y);
    page.drawLine({ start: { x: M, y: y - 8 }, end: { x: 595 - M, y: y - 8 }, thickness: 0.5, color: LINE });
    y -= 24;
  }

  y -= 6;
  const ht = r.total - r.taxIncluded;
  const sum = (label: string, value: string, f = font) => {
    text(page, label, 340, y, f, 10, f === bold ? INK : MUTED);
    right(value, 595 - M - 10, y, f);
    y -= 18;
  };
  sum('Total HT', formatEUR(ht));
  sum(`TVA ${Math.round(VAT_RATE * 100)} %`, formatEUR(r.taxIncluded));
  page.drawLine({ start: { x: 340, y: y + 12 }, end: { x: 595 - M, y: y + 12 }, thickness: 1, color: INK });
  y -= 4;
  sum('Total TTC', formatEUR(r.total), bold);

  y -= 18;
  text(page, 'PAIEMENTS', M, y, bold, 8, MUTED);
  y -= 16;
  for (const p of r.payments) {
    const label = p.status === 'SUCCEEDED' ? 'Paiement' : p.status === 'REFUNDED' ? 'Remboursement' : 'Tentative refusée';
    text(page, `${formatDate(p.createdAt)} · ${label}${p.last4 ? ` · ${p.cardBrand ?? 'Carte'} ••${p.last4}` : ''}`, M, y, font, 9);
    right(`${p.status === 'REFUNDED' ? '-' : ''}${formatEUR(p.amount)}`, 595 - M - 10, y, font, 9, p.status === 'FAILED' ? MUTED : INK);
    y -= 15;
  }

  text(page, `Caution (empreinte bancaire non débitée) : ${formatEUR(r.depositAmount)}`, M, 96, font, 8.5, MUTED);
  text(page, 'ORVANE — Document généré en mode démonstration : paiement effectué avec une carte de test, sans valeur comptable.', M, 80, font, 8, MUTED);
  text(page, 'Conditions de location et d’annulation disponibles sur orvane.fr/conditions-de-location', M, 68, font, 8, MUTED);

  return pdf.save();
}
