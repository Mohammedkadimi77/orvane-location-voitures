import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
const DIR = path.join(process.cwd(), 'storage', 'uploads');

/** Sert les images téléversées par l'administration (hors du dossier public, nom strictement contrôlé). */
export async function GET(_req: Request, ctx: { params: Promise<{ file: string }> }) {
  const { file } = await ctx.params;
  if (!/^[a-z0-9-]+\.webp$/.test(file)) return new NextResponse('Not found', { status: 404 });
  try {
    const buf = await fs.readFile(path.join(DIR, file));
    return new NextResponse(new Uint8Array(buf), { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' } });
  } catch {
    return new NextResponse('Not found', { status: 404 });
  }
}
