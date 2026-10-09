import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { cookies } from "next/headers";
import { db, rowsOf } from "./db";

const scrypt = promisify(scryptCb) as (
  password: string,
  salt: string,
  keylen: number
) => Promise<Buffer>;

export const SESSION_COOKIE = "token";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days, in seconds

export type User = {
  id: number;
  username: string;
  email: string;
  role: "customer" | "admin";
  firstName: string | null;
  lastName: string | null;
  mobile: string | null;
  addressline: string | null;
  country: string | null;
  state: string | null;
  city: string | null;
  gst: string | null;
};

const USER_COLUMNS =
  "id, username, email, role, firstName, lastName, mobile, addressline, country, state, city, gst";

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = await scrypt(password, salt, 64);
  return `${salt}:${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [salt, hashHex] = stored.split(":");
  if (!salt || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(password, salt, expected.length);
  return timingSafeEqual(actual, expected);
}

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("hex");
  const client = await db();
  await client.execute({
    sql: "INSERT INTO sessions (token, userId, expiresAt) VALUES (?, ?, ?)",
    args: [token, userId, Date.now() + SESSION_MAX_AGE * 1000],
  });
  return token;
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_MAX_AGE,
};

/** The logged-in user for this request, or null. */
export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const client = await db();
  const res = await client.execute({
    sql: `SELECT ${USER_COLUMNS.split(", ").map((c) => `u.${c}`).join(", ")}
          FROM sessions s JOIN users u ON u.id = s.userId
          WHERE s.token = ? AND s.expiresAt > ?`,
    args: [token, Date.now()],
  });
  return rowsOf<User>(res)[0] ?? null;
}

export async function deleteSession(token: string) {
  const client = await db();
  await client.execute({ sql: "DELETE FROM sessions WHERE token = ?", args: [token] });
}

export async function findUserById(id: number): Promise<User | null> {
  const client = await db();
  const res = await client.execute({
    sql: `SELECT ${USER_COLUMNS} FROM users WHERE id = ?`,
    args: [id],
  });
  return rowsOf<User>(res)[0] ?? null;
}
