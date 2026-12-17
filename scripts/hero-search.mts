/* eslint-disable @typescript-eslint/no-explicit-any -- réponses JSON brutes de l'API Wikimedia */
const UA = 'OrvaneDemoBuilder/1.0 (open-source demo project)';
const queries = process.argv.slice(2);
for (const q of queries) {
  const url = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({
    format: 'json', action: 'query', generator: 'search', gsrsearch: `${q} filetype:bitmap`, gsrnamespace: '6', gsrlimit: '25',
    prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '2000', iiextmetadatafilter: 'LicenseShortName',
  });
  let json: any = null;
  for (let i = 0; i < 5 && !json; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA } }).catch(() => null);
    const j = r?.ok ? await r.json() : null;
    if (j && !j.error) json = j; else await new Promise((r) => setTimeout(r, 3000));
  }
  console.log('\n## ' + q);
  for (const p of Object.values(json?.query?.pages ?? {}) as any[]) {
    const ii = p.imageinfo?.[0];
    if (!ii || ii.mime !== 'image/jpeg' || ii.width < 2400 || ii.width / ii.height < 1.4) continue;
    const lic = ii.extmetadata?.LicenseShortName?.value ?? '';
    if (!/^(cc0|cc by|cc by-sa|public domain|pd)/i.test(lic) || /nc|nd\b/i.test(lic)) continue;
    console.log(`${p.title} | ${ii.width}x${ii.height} | ${lic} | ${ii.thumburl}`);
  }
  await new Promise((r) => setTimeout(r, 2000));
}
