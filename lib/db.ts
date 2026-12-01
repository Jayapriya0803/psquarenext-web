import { createClient, type Client, type ResultSet } from "@libsql/client";

// Local dev: a SQLite file (local.db). Production (Vercel): a Turso/libSQL URL,
// because Vercel's filesystem is read-only and reset between requests.
const url = process.env.TURSO_DATABASE_URL || "file:local.db";

let client: Client | null = null;
let ready: Promise<void> | null = null;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    passwordHash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'customer',
    firstName TEXT, lastName TEXT,
    mobile TEXT, addressline TEXT,
    country TEXT, state TEXT, city TEXT, gst TEXT,
    resetToken TEXT, resetExpires INTEGER,
    createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expiresAt INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER NOT NULL REFERENCES users(id),
    items TEXT NOT NULL,
    total REAL NOT NULL,
    orderStatus TEXT NOT NULL DEFAULT 'pending',
    createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  `CREATE INDEX IF NOT EXISTS orders_userId ON orders(userId)`,
  `CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    companyname TEXT NOT NULL,
    mobileno TEXT NOT NULL,
    message TEXT NOT NULL,
    createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
];

export async function db(): Promise<Client> {
  if (!client) {
    client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
    ready = client.batch(SCHEMA, "write").then(() => undefined);
  }
  await ready;
  return client;
}

/** libSQL rows are array-like; turn them into plain objects keyed by column. */
export function rowsOf<T>(res: ResultSet): T[] {
  return res.rows.map(
    (row) => Object.fromEntries(res.columns.map((c, i) => [c, row[i]])) as T
  );
}
