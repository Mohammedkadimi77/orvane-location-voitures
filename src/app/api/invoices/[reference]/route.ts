import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { buildInvoicePdf } from '@/lib/booking/invoice-pdf';

export const runtime = 'nodejs';

/** Facture PDF : accessible uniquement au titulaire de la réservation ou à un administrateur. */
export async function GET(_req: Request, ctx: { params: Promise<{ reference: string }> }) {
  const { reference } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  const r = await db.reservation.findUnique({ where: { reference }, select: { userId: true } });
  if (!r || (r.userId !== user.id && user.role !== 'ADMIN')) return NextResponse.json({ error: 'Introuvable' }, { status: 404 });
  const pdf = await buildInvoicePdf(reference);
  if (!pdf) return NextResponse.json({ error: 'Aucune facture pour cette réservation' }, { status: 404 });
  return new NextResponse(Buffer.from(pdf), {
    headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="facture-${reference}.pdf"`, 'Cache-Control': 'private, no-store' },
  });
}
