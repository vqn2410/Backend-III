import { randomBytes, scryptSync } from 'node:crypto';

export function hashPassword(plainPassword) {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = scryptSync(plainPassword, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
}
