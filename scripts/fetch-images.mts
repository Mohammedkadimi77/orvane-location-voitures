/* eslint-disable @typescript-eslint/no-explicit-any -- réponses JSON brutes de l'API Wikimedia */
/**
 * Récupère des photos réelles et librement réutilisables (Wikimedia Commons)
 * pour chaque véhicule de la flotte, les stocke localement dans public/vehicles/
 * et consigne les crédits (auteur, licence, source) dans data/image-credits.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fleet, vehicleSlug } from '../prisma/data/fleet.ts';

const UA = 'OrvaneDemoBuilder/1.0 (open-source demo project)';
const API = 'https://commons.wikimedia.org/w/api.php';
const BAD = /interior|engine|dashboard|wheel|seat|logo|badge|steering|cockpit|trunk|boot|tail ?light|headlight|diagram|drawing|cutaway|crash|accident|wreck|museum|motor|detail|rim|brochure|poster|interieur|innen|sitz|cabine|console|screen|display|charging|charger|production|factory|assembly|sketch|render|model car|toy|scale|police|taxi|rally|race|racing|tuning|wrapped|damaged|burnt|burned|fire|snow|lego|miniature|stamp|ad\b|advert|cars? show|salon|motorshow|concept|prototype/i;
const OK_LICENSE = /^(cc0|cc by|cc by-sa|public domain|pd|attribution)/i;
const NO_LICENSE = /nc|nd\b|fair use/i;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type Info = { title: string; url: string; thumb: string; w: number; h: number; mime: string; license: string; artist: string; page: string };

async function api(params: Record<string, string>, tries = 6): Promise<any> {
  const url = `${API}?${new URLSearchParams({ format: 'json', ...params })}`;
  for (let i = 0; i < tries; i++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } }).catch(() => null);
    if (res?.ok) {
      const json = await res.json();
      if (!json.error) return json;
    }
    await sleep(3000 * (i + 1));
  }
  return null;
}

async function search(query: string): Promise<Info[]> {
  const json = await api({
    action: 'query', generator: 'search', gsrsearch: `${query} filetype:bitmap`, gsrnamespace: '6', gsrlimit: '30',
    prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '1600',
    iiextmetadatafilter: 'LicenseShortName|Artist',
  });
  const pages = Object.values(json?.query?.pages ?? {}) as any[];
  return pages
    .map((p) => {
      const ii = p.imageinfo?.[0];
      if (!ii) return null;
      return {
        title: p.title as string, url: ii.url, thumb: ii.thumburl, w: ii.width, h: ii.height, mime: ii.mime,
        license: ii.extmetadata?.LicenseShortName?.value ?? '',
        artist: String(ii.extmetadata?.Artist?.value ?? 'Auteur inconnu').replace(/<[^>]+>/g, '').trim().slice(0, 120),
        page: ii.descriptionurl as string,
      } as Info;
    })
    .filter(Boolean) as Info[];
}

async function download(url: string, dest: string) {
  for (let i = 0; i < 4; i++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } }).catch(() => null);
    if (res?.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff && buf.length > 40_000) {
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, buf);
        return true;
      }
      return false;
    }
    await sleep(2500 * (i + 1));
  }
  return false;
}

const creditsFile = path.resolve('data/image-credits.json');
const credits: Record<string, any[]> = fs.existsSync(creditsFile) ? JSON.parse(fs.readFileSync(creditsFile, 'utf8')) : {};
const only = process.argv[2];

for (const v of fleet) {
  const slug = vehicleSlug(v);
  if (only && only !== slug) continue;
  if ((credits[slug]?.length ?? 0) >= 3) continue;
  const cands = await search(v.query);
  const picks = cands
    .filter((c) => c.mime === 'image/jpeg' && c.w >= 1800 && c.h <= c.w * 0.85 && c.h >= c.w * 0.5)
    .filter((c) => OK_LICENSE.test(c.license) && !NO_LICENSE.test(c.license))
    .filter((c) => !BAD.test(c.title))
    .filter((c) => v.must.some((m) => c.title.toLowerCase().includes(m)))
    .sort((a, b) => b.w * b.h - a.w * a.h)
    .slice(0, 6);
  const saved: any[] = [];
  for (const c of picks) {
    if (saved.length >= 3) break;
    const file = `public/vehicles/${slug}/${saved.length + 1}.jpg`;
    if (await download(c.thumb, file)) {
      saved.push({ file: `/vehicles/${slug}/${saved.length + 1}.jpg`, title: c.title, author: c.artist, license: c.license, source: c.page });
    }
    await sleep(1200);
  }
  credits[slug] = saved;
  fs.writeFileSync(creditsFile, JSON.stringify(credits, null, 2));
  console.log(`${slug}: ${saved.length} image(s) (${cands.length} candidats)`);
  await sleep(1500);
}
console.log('Terminé');
