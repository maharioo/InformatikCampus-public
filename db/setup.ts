import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { Secret } from 'otpauth';
import { hashCredential } from '../apps/api/security.ts';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();
try {
  await client.query('BEGIN');
  await client.query(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'));
  if (process.env.SYNTHETIC_SEED === '1') {
    for (const suffix of ['a','b']) {
      const school = randomUUID();
      const inserted = await client.query('INSERT INTO school(id,name) VALUES($1,$2) ON CONFLICT(id) DO NOTHING', [
        suffix === 'a' ? 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa' : 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb', 'Testschule ' + suffix.toUpperCase(),
      ]);
      if (!inserted.rowCount) continue;
      const schoolId = suffix === 'a' ? 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa' : 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';
      for (const role of ['admin','teacher','editor']) {
        const id = randomUUID();
        const login = 'test-' + role + '-' + suffix;
        await client.query('INSERT INTO staff(id,school_id,login,password_hash,totp_secret,role) VALUES($1,$2,$3,$4,$5,$6)', [
          id, schoolId, login, await hashCredential('Nur-Synthetisch-2026!'), new Secret({ size: 20 }).base32, role,
        ]);
        if (role !== 'teacher') continue;
        for (const section of ['A','B']) {
          const classId = section === 'A' ? school : randomUUID();
          await client.query('INSERT INTO class(id,school_id,name,year,code) VALUES($1,$2,$3,$4,$5)', [
            classId, schoolId, 'Testklasse 8' + section, '2026/27', 'TEST-' + suffix.toUpperCase() + section,
          ]);
          if (section === 'A') await client.query('INSERT INTO class_teacher VALUES($1,$2,$3)', [schoolId, classId, id]);
          await client.query('INSERT INTO student(school_id,class_id,code,pin_hash) VALUES($1,$2,$3,$4)', [
            schoolId, classId, 'SCHUELER-' + section, await hashCredential('01234567'),
          ]);
        }
      }
    }
  }
  await client.query('COMMIT');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
  await pool.end();
}
