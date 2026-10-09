// Create (or promote) the admin account.
//
//   npm run create-admin -- <username> <email>
//
// Prompts for the password. Uses TURSO_DATABASE_URL / TURSO_AUTH_TOKEN when set
// (production database), otherwise the local file local.db.
import { createClient } from "@libsql/client";
import { randomBytes, scrypt as scryptCb } from "crypto";
import { createInterface } from "readline/promises";
import { promisify } from "util";

const scrypt = promisify(scryptCb);

const [username, email] = process.argv.slice(2).map((s) => s?.trim().toLowerCase());
if (!username || !email) {
  console.error("Usage: npm run create-admin -- <username> <email>");
  process.exit(1);
}

const rl = createInterface({ input: process.stdin, output: process.stdout });
const password = await rl.question("Password (min 6 chars): ");
rl.close();
if (password.length < 6) {
  console.error("Password must be at least 6 characters");
  process.exit(1);
}

// Same format as hashPassword() in lib/auth.ts
const salt = randomBytes(16).toString("hex");
const passwordHash = `${salt}:${(await scrypt(password, salt, 64)).toString("hex")}`;

const db = createClient({
  url: process.env.TURSO_DATABASE_URL || "file:local.db",
  authToken: process.env.TURSO_AUTH_TOKEN,
});

// The app creates tables on first request; make sure they exist for a fresh DB.
await db.execute(`CREATE TABLE IF NOT EXISTS users (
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
)`);

await db.execute({
  sql: `INSERT INTO users (username, email, passwordHash, role, firstName)
        VALUES (?, ?, ?, 'admin', 'Admin')
        ON CONFLICT(username) DO UPDATE SET
          email = excluded.email, passwordHash = excluded.passwordHash, role = 'admin'`,
  args: [username, email, passwordHash],
});

console.log(`Admin "${username}" is ready.`);
