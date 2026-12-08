import { compareSync, hashSync } from "bcryptjs";

const SALT_ROUNDS = 12;

/** Hash a password with bcrypt (security.md §1: Argon2 or bcrypt). */
export function hashPassword(password: string): string {
  return hashSync(password, SALT_ROUNDS);
}

export function verifyPassword(password: string, hash: string): boolean {
  return compareSync(password, hash);
}
