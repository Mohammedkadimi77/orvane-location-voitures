// Illustrations de repli (profil de véhicule) cohérentes avec l'identité visuelle.
import fs from 'node:fs';
const types = {
  economy: { body: 'M40 145 L40 118 Q42 106 62 102 L110 96 Q135 60 175 56 L255 56 Q290 58 310 92 L352 100 Q368 104 368 124 L368 145 Z', win: 'M122 94 Q142 66 178 64 L250 64 Q278 66 296 92 Z' },
  compact: { body: 'M36 146 L36 120 Q40 106 62 102 L116 96 Q142 58 184 54 L262 56 Q296 60 316 94 L358 102 Q372 106 372 126 L372 146 Z', win: 'M128 94 Q148 64 186 62 L256 64 Q282 68 302 92 Z' },
  suv: { body: 'M36 148 L36 112 Q38 98 60 94 L104 90 Q118 56 160 48 L290 48 Q318 52 332 90 L362 96 Q372 100 372 122 L372 148 Z', win: 'M118 88 Q130 60 164 56 L286 56 Q308 60 320 88 Z' },
  luxury: { body: 'M30 146 L30 120 Q34 108 60 104 L130 98 Q160 62 210 58 L262 58 Q300 62 322 96 L362 104 Q374 108 374 126 L374 146 Z', win: 'M142 96 Q166 68 212 66 L258 66 Q288 70 308 94 Z' },
  sport: { body: 'M26 146 L26 126 Q30 114 60 110 L140 102 Q176 72 220 70 L256 72 Q300 80 330 104 L368 112 Q380 116 380 130 L380 146 Z', win: 'M160 100 Q184 78 222 76 L252 78 Q282 84 306 102 Z' },
  electric: { body: 'M30 146 L30 122 Q34 108 64 104 L120 98 Q160 58 214 56 Q270 56 316 98 L364 108 Q376 112 376 128 L376 146 Z', win: 'M136 96 Q166 66 214 64 Q262 64 298 96 Z' },
  family: { body: 'M34 148 L34 108 Q36 94 58 90 L100 88 Q112 52 150 46 L300 46 Q330 50 340 86 L364 94 Q374 98 374 124 L374 148 Z', win: 'M114 86 Q124 58 154 54 L296 54 Q320 58 330 86 Z' },
};
for (const [k, t] of Object.entries(types)) {
  const accent = k === 'electric' ? '<path d="M200 118h-9l5-14h-8l12-16-4 12h9z" fill="#C99D5D" transform="translate(-4 10) scale(1.2)"/>' : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" role="img" aria-label="Illustration ${k}">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F5F2EC"/><stop offset="1" stop-color="#E4DDCF"/></linearGradient></defs>
<rect width="400" height="240" fill="url(#g)"/>
<ellipse cx="200" cy="186" rx="170" ry="9" fill="#0E1115" opacity=".14"/>
<g transform="translate(0 20)"><path d="${t.body}" fill="#161A20"/><path d="${t.win}" fill="#343B47"/><path d="${t.body.split(' ').slice(0,3).join(' ')}" fill="none"/>
<rect x="30" y="140" width="352" height="4" rx="2" fill="#C99D5D" opacity=".9"/>${accent}
<g><circle cx="98" cy="150" r="30" fill="#0E1115"/><circle cx="98" cy="150" r="14" fill="#9AA1AD"/><circle cx="98" cy="150" r="5" fill="#161A20"/>
<circle cx="308" cy="150" r="30" fill="#0E1115"/><circle cx="308" cy="150" r="14" fill="#9AA1AD"/><circle cx="308" cy="150" r="5" fill="#161A20"/></g></g></svg>`;
  fs.writeFileSync(`public/vehicles/fallback/${k}.svg`, svg);
}
