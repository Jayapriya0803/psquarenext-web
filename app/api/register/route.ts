import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  createSession,
  findUserById,
  hashPassword,
  sessionCookieOptions,
  SESSION_COOKIE,
} from "@/lib/auth";

// Admin accounts are created with `npm run create-admin`, never through signup.
const RESERVED_USERNAMES = ["psquare", "admin"];

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const username = String(body.username || "").trim().toLowerCase();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!username || !email || !password) {
      return NextResponse.json(
        { message: "Username, email and password are required" },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { message: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }
    if (RESERVED_USERNAMES.includes(username)) {
      return NextResponse.json(
        { message: "This username is not available" },
        { status: 400 }
      );
    }

    const client = await db();

    const existing = await client.execute({
      sql: "SELECT username, email FROM users WHERE username = ? OR email = ?",
      args: [username, email],
    });
    if (existing.rows.length) {
      const taken = existing.rows[0].email === email ? "Email" : "Username";
      return NextResponse.json(
        { message: `${taken} is already taken` },
        { status: 400 }
      );
    }

    const inserted = await client.execute({
      sql: `INSERT INTO users (username, email, passwordHash, firstName, lastName,
                               mobile, addressline, country, state, city, gst)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        username,
        email,
        await hashPassword(password),
        body.firstName ?? null,
        body.lastName ?? null,
        body.mobile ?? null,
        body.addressline ?? null,
        body.country ?? null,
        body.state ?? null,
        body.city ?? null,
        body.gst || null,
      ],
    });

    const userId = Number(inserted.lastInsertRowid);
    const user = await findUserById(userId);
    const token = await createSession(userId);

    const response = NextResponse.json({ success: true, user });
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
    return response;
  } catch (error) {
    console.error("REGISTER SERVER ERROR:", error);
    return NextResponse.json(
      { message: "Server error during registration" },
      { status: 500 }
    );
  }
}
