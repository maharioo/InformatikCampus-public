import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import type { FastifyRequest } from 'fastify';
import type { Pool } from 'pg';
import { randomBytes } from 'node:crypto';
import { hashCredential, matchesCredential, randomCode, randomPin, tokenHash, totp } from './security.ts';

type Actor = { id: string; school_id: string; role: 'admin' | 'teacher' | 'editor' | 'student'; class_id: string | null; label: string };
const object = (properties: Record<string, unknown>) => ({
  type: 'object', additionalProperties: false, required: Object.keys(properties), properties,
});
const str = (maxLength: number, pattern?: string) => ({ type: 'string', minLength: 1, maxLength, pattern });
const code = str(32, '^[A-Za-z0-9-]+$');
const classParams = object({ id: { type: 'string', format: 'uuid' } });
const learningSettings = object({
  level: { type: 'string', enum: ['basis', 'standard', 'profi'] },
  language: { type: 'string', enum: ['de', 'de-einfach'] },
});
type LearningSettings = { level: 'basis' | 'standard' | 'profi'; language: 'de' | 'de-einfach' };
const cookieName = 'campus_session';
const invalid = { message: 'Anmeldung fehlgeschlagen.' };

export async function createApp(pool: Pool, origin: string) {
  const app = Fastify({ ajv: { customOptions: { removeAdditional: false, coerceTypes: false } } });
  const secure = new URL(origin).protocol === 'https:';
  const fallbackHash = await hashCredential(randomCode());
  await app.register(cookie);
  await app.register(rateLimit, { global: false, errorResponseBuilder: () => ({ statusCode: 429, message: 'Zu viele Versuche. Bitte warte kurz.' }) });
  app.addHook('onRequest', async (request, reply) => {
    reply.header('X-Content-Type-Options', 'nosniff').header('Referrer-Policy', 'no-referrer')
      .header('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
    if (!request.url.startsWith('/api/')) return;
    reply.header('Cache-Control', 'no-store');
    if (!['GET','HEAD','OPTIONS'].includes(request.method) && request.headers.origin !== origin) {
      return reply.code(403).send({ message: 'Diese Anfrage ist nicht erlaubt.' });
    }
  });

  async function actor(request: FastifyRequest) {
    const token = request.cookies[cookieName];
    if (!token || !/^[a-f0-9]{64}$/.test(token)) return undefined;
    const { rows } = await pool.query<Actor>(`
      SELECT a.id, a.school_id, a.role, NULL::uuid class_id, a.login label
      FROM session s JOIN staff a ON a.id=s.staff_id WHERE s.token_hash=$1 AND s.expires_at>now()
      UNION ALL
      SELECT a.id,a.school_id,'student',a.class_id,a.code
      FROM session s JOIN student a ON a.id=s.student_id WHERE s.token_hash=$1 AND s.expires_at>now()
    `, [tokenHash(token)]);
    return rows[0];
  }

  app.get('/api/v1/health', async (_, reply) => {
    await pool.query('SELECT 1');
    return reply.send({ status: 'ok' });
  });

  const loginLimit = { rateLimit: { max: 10, timeWindow: '1 minute' } };
  const perAccount = new Map<string, { count: number; until: number }>();
  function accountAllowed(key: string) {
    const now = Date.now();
    const previous = perAccount.get(key);
    if (previous && previous.until > now) return ++previous.count <= 8;
    if (perAccount.size >= 4096) {
      for (const [entry, value] of perAccount) if (value.until <= now) perAccount.delete(entry);
      if (perAccount.size >= 4096) return false;
    }
    perAccount.set(key, { count: 1, until: now + 60_000 });
    return true;
  }

  app.post<{ Body: { login: string; password: string; otp: string } }>('/api/v1/session/staff', {
    schema: { body: object({ login: code, password: str(256), otp: str(6, '^\\d{6}$') }) },
    config: loginLimit,
  }, async (request, reply) => {
    const { login, password, otp } = request.body;
    if (!accountAllowed('staff:' + login.toLowerCase())) return reply.code(429).send({ message: 'Zu viele Versuche.' });
    const { rows } = await pool.query('SELECT id,password_hash,totp_secret FROM staff WHERE login=$1', [login.toLowerCase()]);
    const staff = rows[0];
    const valid = await matchesCredential(password, staff?.password_hash ?? fallbackHash);
    if (!staff || !valid) return reply.code(401).send(invalid);
    const timestamp = Date.now();
    const delta = totp(staff.totp_secret).validate({ token: otp, window: 1, timestamp });
    if (delta === null) return reply.code(401).send(invalid);
    const step = Math.floor(timestamp / 30_000) + delta;
    const accepted = await pool.query('UPDATE staff SET last_totp_step=$2 WHERE id=$1 AND (last_totp_step IS NULL OR last_totp_step<$2)', [staff.id,step]);
    if (!accepted.rowCount) return reply.code(401).send(invalid);
    return issueSession(request, reply, staff.id, null);
  });

  app.post<{ Body: { classCode: string; studentCode: string; pin: string } }>('/api/v1/session/student', {
    schema: { body: object({ classCode: code, studentCode: code, pin: str(8, '^\\d{8}$') }) },
    config: loginLimit,
  }, async (request, reply) => {
    const { classCode, studentCode, pin } = request.body;
    const key = classCode.toUpperCase() + ':' + studentCode.toUpperCase();
    if (!accountAllowed('student:' + key)) return reply.code(429).send({ message: 'Zu viele Versuche.' });
    const { rows } = await pool.query(`
      SELECT s.id,s.pin_hash FROM student s JOIN class c ON c.id=s.class_id
      WHERE c.code=$1 AND s.code=$2`, [classCode.toUpperCase(), studentCode.toUpperCase()]);
    const student = rows[0];
    const valid = await matchesCredential(pin, student?.pin_hash ?? fallbackHash);
    if (!student || !valid) return reply.code(401).send(invalid);
    return issueSession(request, reply, null, student.id, student.pin_hash);
  });

  async function issueSession(request: FastifyRequest, reply: import('fastify').FastifyReply, staffId: string | null, studentId: string | null, expectedPinHash?: string) {
    const token = randomBytes(32).toString('hex');
    await revoke(request);
    const inserted = studentId
      ? await pool.query(`
        INSERT INTO session
        SELECT $1,NULL,id,now()+interval '8 hours' FROM (
          SELECT id FROM student WHERE id=$2 AND pin_hash=$3 FOR UPDATE
        ) AS verified
      `, [tokenHash(token),studentId,expectedPinHash])
      : await pool.query(`INSERT INTO session VALUES($1,$2,NULL,now()+interval '8 hours')`, [tokenHash(token),staffId]);
    if (!inserted.rowCount) return reply.code(401).send(invalid);
    return reply.setCookie(cookieName, token, { httpOnly: true, secure, sameSite: 'strict', path: '/', maxAge: 28800 }).code(204).send();
  }

  async function revoke(request: FastifyRequest) {
    const token = request.cookies[cookieName];
    if (token) await pool.query('DELETE FROM session WHERE token_hash=$1', [tokenHash(token)]);
  }

  app.delete('/api/v1/session', async (request, reply) => {
    await revoke(request);
    return reply.clearCookie(cookieName, { path: '/', secure, httpOnly: true, sameSite: 'strict' }).code(204).send();
  });
  app.get('/api/v1/me', async (request, reply) => {
    const current = await actor(request);
    if (!current) return reply.code(401).send({ message: 'Bitte melde dich an.' });
    if (current.role !== 'student') return { role: current.role, label: current.label };
    const { rows } = await pool.query<LearningSettings>(
      'SELECT learning_level level,learning_language language FROM student WHERE id=$1', [current.id]);
    return { role: current.role, label: current.label, settings: rows[0] };
  });

  async function permittedClass(current: Actor, id: string) {
    const { rowCount } = await pool.query(`
      SELECT 1 FROM class c WHERE c.school_id=$1 AND c.id=$2
      AND ($3='admin' OR ($3='teacher' AND EXISTS(
         SELECT 1 FROM class_teacher t WHERE t.class_id=c.id AND t.staff_id=$4
      )))`, [current.school_id,id,current.role,current.id]);
    return !!rowCount;
  }

  app.get('/api/v1/classes', async (request, reply) => {
    const current = await actor(request);
    if (!current) return reply.code(401).send();
    if (current.role === 'editor') return reply.code(403).send();
    const { rows } = await pool.query(`
      SELECT c.id,c.name,c.year,CASE WHEN $2='student' THEN NULL ELSE c.code END code FROM class c
      WHERE c.school_id=$1 AND ($2='admin' OR ($2='student' AND c.id=$4) OR ($2='teacher' AND EXISTS (
        SELECT 1 FROM class_teacher t WHERE t.class_id=c.id AND t.staff_id=$3
      ))) ORDER BY c.year DESC,c.name`, [current.school_id,current.role,current.id,current.class_id]);
    return rows;
  });

  app.post<{ Body: { name: string; year: string } }>('/api/v1/classes', {
    schema: { body: object({ name: str(60, '\\S'), year: str(7, '^20[0-9]{2}/[0-9]{2}$') }) },
  }, async (request, reply) => {
    const current = await actor(request);
    if (!current) return reply.code(401).send();
    if (!['teacher','admin'].includes(current.role)) return reply.code(403).send();
    const { name, year } = request.body;
    const { rows } = await pool.query(`
      WITH created AS (
        INSERT INTO class(school_id,name,year,code) VALUES($1,$2,$3,$4)
        ON CONFLICT(school_id,year,name) DO NOTHING RETURNING id,name,year,code
      ), linked AS (
        INSERT INTO class_teacher(school_id,class_id,staff_id)
        SELECT $1,id,$5 FROM created WHERE $6='teacher'
      ) SELECT * FROM created`, [current.school_id,name.trim(),year,randomCode(),current.id,current.role]);
    return rows[0] ? reply.code(201).send(rows[0]) : reply.code(409).send({ message: 'Diese Klasse gibt es bereits.' });
  });

  app.get<{ Params: { id: string } }>('/api/v1/classes/:id/students', { schema: { params: classParams } }, async (request, reply) => {
    const current = await actor(request);
    if (!current) return reply.code(401).send();
    if (!await permittedClass(current, request.params.id)) return reply.code(404).send();
    const { rows } = await pool.query(`
      SELECT code,learning_level level,learning_language language FROM student
      WHERE school_id=$1 AND class_id=$2 ORDER BY code`, [current.school_id,request.params.id]);
    return rows;
  });

  // Lerneinstellungen setzt nur die zuständige Lehrkraft oder Administration, nie das Schülerkonto selbst.
  app.put<{ Params: { id: string; studentCode: string }; Body: LearningSettings }>('/api/v1/classes/:id/students/:studentCode/settings', {
    schema: { params: object({ ...classParams.properties, studentCode: code }), body: learningSettings },
  }, async (request, reply) => {
    const current = await actor(request);
    if (!current) return reply.code(401).send();
    const { id, studentCode } = request.params;
    if (!await permittedClass(current, id)) return reply.code(404).send();
    const { rows } = await pool.query(`
      UPDATE student SET learning_level=$4,learning_language=$5
      WHERE school_id=$1 AND class_id=$2 AND code=$3
      RETURNING code,learning_level level,learning_language language`,
    [current.school_id,id,studentCode,request.body.level,request.body.language]);
    return rows[0] ?? reply.code(404).send();
  });

  app.put<{ Params: { id: string }; Body: LearningSettings }>('/api/v1/classes/:id/settings', {
    schema: { params: classParams, body: learningSettings },
  }, async (request, reply) => {
    const current = await actor(request);
    if (!current) return reply.code(401).send();
    if (!await permittedClass(current, request.params.id)) return reply.code(404).send();
    const { rowCount } = await pool.query(
      'UPDATE student SET learning_level=$3,learning_language=$4 WHERE school_id=$1 AND class_id=$2',
      [current.school_id,request.params.id,request.body.level,request.body.language]);
    return { updated: rowCount ?? 0 };
  });

  app.post<{ Params: { id: string }; Body: { count: number } }>('/api/v1/classes/:id/students', {
    schema: { params: classParams, body: object({ count: { type: 'integer', minimum: 1, maximum: 32 } }) },
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
  }, async (request, reply) => {
    const current = await actor(request);
    if (!current) return reply.code(401).send();
    if (!await permittedClass(current, request.params.id)) return reply.code(404).send();
    const accounts = [];
    for (let index = 0; index < request.body.count; index++) {
      const pin = randomPin();
      accounts.push({ code: randomCode(), pin, hash: await hashCredential(pin) });
    }
    const result = await pool.query(`
      INSERT INTO student(school_id,class_id,code,pin_hash)
      SELECT $1,$2,values.code,values.hash FROM unnest($3::text[],$4::text[]) AS values(code,hash)
    `, [current.school_id,request.params.id,accounts.map(item => item.code),accounts.map(item => item.hash)]);
    if (!result.rowCount) return reply.code(500).send();
    return reply.code(201).send(accounts.map(({ code, pin }) => ({ code, pin })));
  });
  app.put<{ Params: { id: string; studentCode: string } }>('/api/v1/classes/:id/students/:studentCode/pin', {
    schema: { params: object({ ...classParams.properties, studentCode: code }) },
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
  }, async (request, reply) => {
    const current = await actor(request);
    if (!current) return reply.code(401).send();
    const { id, studentCode } = request.params;
    if (!await permittedClass(current, id)) return reply.code(404).send();
    const pin = randomPin();
    const hash = await hashCredential(pin);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query(
        'UPDATE student SET pin_hash=$4 WHERE school_id=$1 AND class_id=$2 AND code=$3 RETURNING id',
        [current.school_id,id,studentCode,hash],
      );
      if (!rows[0]) {
        await client.query('ROLLBACK');
        return reply.code(404).send();
      }
      await client.query('DELETE FROM session WHERE student_id=$1', [rows[0].id]);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    return { code: studentCode, pin };
  });
  return app;
}
