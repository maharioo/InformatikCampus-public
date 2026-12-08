import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { Pool } from 'pg';
import { Secret } from 'otpauth';
import { createApp } from './app.ts';
import { hashCredential, matchesCredential, totp } from './security.ts';

test('PINs behalten führende Nullen und werden gesalzen gehasht', async () => {
  const hash = await hashCredential('01234567');
  expect(hash).not.toBe(await hashCredential('01234567'));
  expect(await matchesCredential('01234567', hash)).toBe(true);
  expect(await matchesCredential('12345670', hash)).toBe(false);
});

const database = process.env.TEST_DATABASE_URL;
const origin = 'http://localhost:3000';
const headers = { origin };
const schema = 'test_' + randomUUID().replaceAll('-', '');
let control: Pool;
let pool: Pool;
let app: Awaited<ReturnType<typeof createApp>>;

beforeAll(async () => {
  if (!database) return;
  control = new Pool({ connectionString: database });
  await control.query('CREATE SCHEMA ' + schema);
  pool = new Pool({ connectionString: database, options: '-c search_path=' + schema });
  await pool.query(await readFile(new URL('../../db/schema.sql', import.meta.url), 'utf8'));
  app = await createApp(pool, origin);
});
afterAll(async () => {
  await app?.close();
  await pool?.end();
  if (control) {
    await control.query('DROP SCHEMA IF EXISTS ' + schema + ' CASCADE');
    await control.end();
  }
});

test.skipIf(!database)('MFA, Klassen- und Schulgrenzen, Kontenstapel und Sitzungswiderruf', async () => {
  const schools = [randomUUID(),randomUUID()];
  const own = randomUUID();
  const otherClass = randomUUID();
  const otherSchool = randomUUID();
  const secret = new Secret({ size: 20 }).base32;
  const teacher = randomUUID();
  const editor = randomUUID();
  const hash = await hashCredential('Synthetisches Passwort');
  await pool.query("INSERT INTO school VALUES ($1,'Test A'),($2,'Test B')", schools);
  await pool.query(`
    INSERT INTO staff(id,school_id,login,password_hash,totp_secret,role)
    VALUES ($1,$2,'test-lehrkraft',$3,$4,'teacher'),($5,$2,'test-redaktion',$3,$4,'editor')
  `, [teacher,schools[0],hash,secret,editor]);
  await pool.query(`
    INSERT INTO class(id,school_id,name,year,code) VALUES
    ($1,$4,'8A','2026/27','TEST-A'),($2,$4,'8B','2026/27','TEST-B'),($3,$5,'8A','2026/27','TEST-C')
  `, [own,otherClass,otherSchool,...schools]);
  await pool.query('INSERT INTO class_teacher VALUES($1,$2,$3)', [schools[0],own,teacher]);

  const otp = totp(secret).generate();
  const wrongOtp = Array.from({ length: 10 }, (_, index) => String(index).repeat(6))
    .find(value => totp(secret).validate({ token: value, window: 2 }) === null)!;
  const staffLogin = (login: string, value: string) => app.inject({
    method: 'POST', url: '/api/v1/session/staff', headers, payload: { login, password: 'Synthetisches Passwort', otp: value },
  });
  const sessionHeaders = (result: Awaited<ReturnType<typeof staffLogin>>) => ({
    origin, cookie: String(result.headers['set-cookie']).split(';')[0],
  });
  expect((await staffLogin('test-lehrkraft', wrongOtp)).statusCode).toBe(401);
  const credentials = await staffLogin('test-lehrkraft', otp);
  expect(credentials.statusCode).toBe(204);
  expect(credentials.headers['set-cookie']).toContain('HttpOnly');
  expect((await staffLogin('test-lehrkraft', otp)).statusCode).toBe(401);
  const staffHeaders = sessionHeaders(credentials);
  const editorSession = await staffLogin('test-redaktion', otp);
  expect(editorSession.statusCode).toBe(204);
  expect((await app.inject({ url: '/api/v1/classes', headers: sessionHeaders(editorSession) })).statusCode).toBe(403);
  const getClasses = await app.inject({ url: '/api/v1/classes', headers: staffHeaders });
  expect(getClasses.statusCode).toBe(200);
  expect(getClasses.json().map((entry: { id: string }) => entry.id)).toEqual([own]);
  for (const id of [otherClass,otherSchool]) {
    expect((await app.inject({ url: '/api/v1/classes/' + id + '/students', headers: staffHeaders })).statusCode).toBe(404);
    expect((await app.inject({ method: 'POST', url: '/api/v1/classes/' + id + '/students', headers: staffHeaders, payload: { count: 1 } })).statusCode).toBe(404);
  }
  expect((await app.inject({ method: 'POST', url: '/api/v1/classes', headers: { ...staffHeaders, origin: 'https://other.invalid' }, payload: { name: '8C', year: '2026/27' } })).statusCode).toBe(403);
  const created = await app.inject({ method: 'POST', url: '/api/v1/classes', headers: staffHeaders, payload: { name: '8C', year: '2026/27' } });
  expect(created.statusCode).toBe(201);
  expect((await app.inject({ url: '/api/v1/classes/' + created.json().id + '/students', headers: staffHeaders })).statusCode).toBe(200);
  const cards = await app.inject({ method: 'POST', url: '/api/v1/classes/' + own + '/students', headers: staffHeaders, payload: { count: 2 } });
  expect(cards.statusCode).toBe(201);
  expect(cards.json()).toHaveLength(2);
  const [{ code, pin }] = cards.json();
  const student = await app.inject({ method: 'POST', url: '/api/v1/session/student', headers, payload: { classCode: 'TEST-A', studentCode: code, pin } });
  expect(student.statusCode).toBe(204);
  const studentHeaders = sessionHeaders(student);
  const visible = await app.inject({ url: '/api/v1/classes', headers: studentHeaders });
  expect(visible.json()).toEqual([{ id: own, name: '8A', year: '2026/27', code: null }]);
  expect((await app.inject({ url: '/api/v1/classes/' + own + '/students', headers: studentHeaders })).statusCode).toBe(404);
  expect((await app.inject({ url: '/api/v1/me', headers: studentHeaders })).json().settings).toEqual({ level: 'standard', language: 'de' });
  const settingsUrl = '/api/v1/classes/' + own + '/students/' + code + '/settings';
  const basis = { level: 'basis', language: 'de-einfach' };
  expect((await app.inject({ method: 'PUT', url: settingsUrl, headers: studentHeaders, payload: { level: 'profi', language: 'de' } })).statusCode).toBe(404);
  expect((await app.inject({ method: 'PUT', url: settingsUrl, headers: staffHeaders, payload: { level: 'expert', language: 'de' } })).statusCode).toBe(400);
  expect((await app.inject({ method: 'PUT', url: '/api/v1/classes/' + otherClass + '/students/' + code + '/settings', headers: staffHeaders, payload: basis })).statusCode).toBe(404);
  const updated = await app.inject({ method: 'PUT', url: settingsUrl, headers: staffHeaders, payload: basis });
  expect(updated.statusCode).toBe(200);
  expect(updated.json()).toEqual({ code, ...basis });
  expect((await app.inject({ url: '/api/v1/me', headers: studentHeaders })).json().settings).toEqual(basis);
  const roster = await app.inject({ url: '/api/v1/classes/' + own + '/students', headers: staffHeaders });
  expect(roster.json()).toContainEqual({ code, ...basis });
  const classWide = await app.inject({ method: 'PUT', url: '/api/v1/classes/' + own + '/settings', headers: staffHeaders, payload: { level: 'profi', language: 'de' } });
  expect(classWide.json()).toEqual({ updated: 2 });
  expect((await app.inject({ method: 'PUT', url: '/api/v1/classes/' + own + '/settings', headers: studentHeaders, payload: basis })).statusCode).toBe(404);
  expect((await app.inject({ url: '/api/v1/me', headers: studentHeaders })).json().settings).toEqual({ level: 'profi', language: 'de' });
  const reset = await app.inject({ method: 'PUT', url: '/api/v1/classes/' + own + '/students/' + code + '/pin', headers: staffHeaders });
  expect(reset.statusCode).toBe(200);
  expect((await app.inject({ url: '/api/v1/me', headers: studentHeaders })).statusCode).toBe(401);
  const renewed = await app.inject({ method: 'POST', url: '/api/v1/session/student', headers, payload: { classCode: 'TEST-A', studentCode: code, pin: reset.json().pin } });
  expect(renewed.statusCode).toBe(204);
  expect((await app.inject({ method: 'DELETE', url: '/api/v1/session', headers: sessionHeaders(renewed) })).statusCode).toBe(204);
  expect((await app.inject({ url: '/api/v1/me', headers: studentHeaders })).statusCode).toBe(401);
}, 15000);
