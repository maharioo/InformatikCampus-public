import { Pool } from 'pg';
import { totp } from '../apps/api/security.ts';

if (process.env.SYNTHETIC_SEED !== '1') throw new Error('Nur für synthetische Entwicklungsdaten.');
const login = process.argv[2] ?? 'test-teacher-a';
if (!/^test-(teacher|admin|editor)-[ab]$/.test(login)) throw new Error('Unbekanntes Testkonto.');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try {
  const { rows } = await pool.query('SELECT totp_secret FROM staff WHERE login=$1', [login]);
  if (!rows[0]) throw new Error('Zuerst npm run db:setup ausführen.');
  console.log(totp(rows[0].totp_secret).generate());
} finally {
  await pool.end();
}
