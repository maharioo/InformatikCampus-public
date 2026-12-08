import { argon2, randomBytes, randomInt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { Secret, TOTP } from 'otpauth';

const derive = promisify(argon2);
const parameters = { memory: 19456, passes: 2, parallelism: 1, tagLength: 32 };

export function randomCode() {
  return randomBytes(8).toString('hex').toUpperCase();
}

export function randomPin() {
  return String(randomInt(100_000_000)).padStart(8, '0');
}

export async function hashCredential(value: string) {
  const nonce = randomBytes(16);
  const digest = await derive('argon2id', { ...parameters, message: Buffer.from(value), nonce });
  return [nonce.toString('hex'), digest.toString('hex')].join('.');
}

export async function matchesCredential(value: string, stored: string) {
  const [salt, hash] = stored.split('.');
  const digest = await derive('argon2id', {
    ...parameters, message: Buffer.from(value), nonce: Buffer.from(salt, 'hex'),
  });
  return timingSafeEqual(digest, Buffer.from(hash, 'hex'));
}

export function tokenHash(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export function totp(secret: string) {
  return new TOTP({ issuer: 'InformatikCampus', secret: Secret.fromBase32(secret) });
}
