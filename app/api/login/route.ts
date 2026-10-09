import { NextResponse } from "next/server";
import { db, rowsOf } from "@/lib/db";
import {
  createSession,
  sessionCookieOptions,
  SESSION_COOKIE,
  verifyPassword,
  type User,
} from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // usernames and emails are stored lowercase
    const identifier: string = (body.identifier || "").trim().toLowerCase();
    const password: string = body.password || "";

    if (!identifier || !password) {
      return NextResponse.json(
        { message: "Username/Email and password required" },
        { status: 400 }
      );
    }

    const client = await db();
    const res = await client.execute({
      sql: `SELECT id, username, email, role, firstName, lastName, mobile, addressline,
                   country, state, city, gst, passwordHash
            FROM users WHERE username = ? OR email = ?`,
      args: [identifier, identifier],
    });
    const row = rowsOf<User & { passwordHash: string }>(res)[0];

    if (!row || !(await verifyPassword(password, row.passwordHash))) {
      return NextResponse.json(
        { message: "Invalid identifier or password" },
        { status: 400 }
      );
    }

    const { passwordHash: _, ...user } = row;
    const token = await createSession(user.id);

    // The session itself lives in the httpOnly cookie; `jwt` only tells the
    // navbar (which checks localStorage) that someone is logged in.
    const response = NextResponse.json({ success: true, jwt: "session", user });
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
    return response;
  } catch (error) {
    console.error("LOGIN ERROR:", error);
    return NextResponse.json(
      { message: "Login server error" },
      { status: 500 }
    );
  }
}
