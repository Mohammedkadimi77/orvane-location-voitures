// Démarre un PostgreSQL local embarqué (aucun Docker requis) pour le développement.
import EmbeddedPostgres from 'embedded-postgres';
import fs from 'node:fs';
import path from 'node:path';

const dir = path.resolve('.pgdata');
const port = Number(process.env.PG_PORT ?? 5433);
const fresh = !fs.existsSync(path.join(dir, 'PG_VERSION'));

const pg = new EmbeddedPostgres({
  databaseDir: dir,
  user: 'orvane',
  password: 'orvane_dev',
  port,
  persistent: true,
  initdbFlags: ['--encoding=UTF8', '--locale=C', '--lc-messages=C'],
  onLog: () => {},
  onError: (e) => console.error(String(e)),
});

if (fresh) await pg.initialise();
await pg.start();
if (fresh) await pg.createDatabase('orvane');
console.log(`PostgreSQL prêt sur postgresql://orvane:orvane_dev@localhost:${port}/orvane`);

const stop = async () => { await pg.stop(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
setInterval(() => {}, 1 << 30);
