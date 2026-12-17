import 'server-only';
import fs from 'node:fs/promises';
import path from 'node:path';
import { del, put } from '@vercel/blob';

/**
 * Stockage des photos téléversées par l'administration.
 * - En ligne (variable BLOB_READ_WRITE_TOKEN présente) : Vercel Blob, URL publique permanente.
 * - En local : dossier `storage/uploads`, servi par /api/uploads/[file].
 * Le disque d'un hébergement serverless étant temporaire, Blob est requis en production.
 */
export const UPLOAD_DIR = path.join(process.cwd(), 'storage', 'uploads');
const LOCAL_PREFIX = '/api/uploads/';
const blobEnabled = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

export async function saveUpload(name: string, data: Buffer, contentType: string): Promise<string> {
  if (blobEnabled()) {
    const blob = await put(`vehicles/${name}`, data, { access: 'public', contentType, addRandomSuffix: false, cacheControlMaxAge: 31_536_000 });
    return blob.url;
  }
  if (process.env.VERCEL) throw new Error('Stockage des images non configuré : ajoutez BLOB_READ_WRITE_TOKEN (Vercel Blob).');
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), data);
  return `${LOCAL_PREFIX}${name}`;
}

/** Vrai pour une image téléversée (à supprimer avec le véhicule), faux pour les photos livrées et illustrations. */
export const isUpload = (url: string) => url.startsWith(LOCAL_PREFIX) || /^https:\/\/[^/]+\.public\.blob\.vercel-storage\.com\//.test(url);

export async function deleteUpload(url: string) {
  if (url.startsWith(LOCAL_PREFIX)) return fs.rm(path.join(UPLOAD_DIR, path.basename(url)), { force: true });
  if (isUpload(url) && blobEnabled()) await del(url).catch((e) => console.error('blob delete', e));
}
