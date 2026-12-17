import sharp from 'sharp';
import fs from 'node:fs';
const n = process.argv[2] ?? '1';
const out = process.argv[3];
const dirs = fs.readdirSync('public/vehicles').filter((d) => fs.existsSync(`public/vehicles/${d}/${n}.jpg`));
const W = 400, H = 250, COLS = 6;
const tiles = await Promise.all(dirs.map(async (d, i) => {
  const img = await sharp(`public/vehicles/${d}/${n}.jpg`).resize(W, H, { fit: 'cover' }).jpeg({ quality: 70 }).toBuffer();
  const label = Buffer.from(`<svg width="${W}" height="26"><rect width="${W}" height="26" fill="#000" opacity=".65"/><text x="8" y="18" font-size="15" fill="#fff" font-family="Arial">${d}</text></svg>`);
  const tile = await sharp(img).composite([{ input: label, gravity: 'south' }]).toBuffer();
  return { input: tile, left: (i % COLS) * W, top: Math.floor(i / COLS) * H };
}));
await sharp({ create: { width: COLS * W, height: Math.ceil(dirs.length / COLS) * H, channels: 3, background: '#222' } }).composite(tiles).jpeg({ quality: 72 }).toFile(out);
console.log(dirs.length);
