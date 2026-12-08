import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';
import staticFiles from '@fastify/static';
import { createApp } from './app.ts';

const database = process.env.DATABASE_URL;
const origin = process.env.APP_ORIGIN;
if (!database || !origin || new URL(origin).origin !== origin) throw new Error('DATABASE_URL und APP_ORIGIN setzen.');
const pool = new Pool({ connectionString: database });
const app = await createApp(pool, origin);
const root = fileURLToPath(new URL('../../dist/web', import.meta.url));
if (existsSync(root)) await app.register(staticFiles, { root });
app.addHook('onClose', async () => { await pool.end(); });
for (const signal of ['SIGINT','SIGTERM']) process.once(signal, () => { void app.close(); });
await app.listen({ host: process.env.BIND_HOST ?? '127.0.0.1', port: 3000 });
