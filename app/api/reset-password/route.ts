import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const code = body.code;
    const password = body.password;
    const passwordConfirmation = body.passwordConfirmation;

    // ---- validation ----
    if (!code || !password || !passwordConfirmation) {
      return NextResponse.json(
        { message: "All fields are required" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { message: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    if (password !== passwordConfirmation) {
      return NextResponse.json(
        { message: "Passwords do not match" },
        { status: 400 }
      );
    }

    const client = await db();
    const res = await client.execute({
      sql: "SELECT id FROM users WHERE resetToken = ? AND resetExpires > ?",
      args: [createHash("sha256").update(String(code)).digest("hex"), Date.now()],
    });

    if (!res.rows.length) {
      return NextResponse.json(
        { message: "Reset link expired or invalid. Please request a new one." },
        { status: 400 }
      );
    }

    const userId = res.rows[0].id;
    await client.batch(
      [
        {
          sql: "UPDATE users SET passwordHash = ?, resetToken = NULL, resetExpires = NULL WHERE id = ?",
          args: [await hashPassword(password), userId],
        },
        // log out everywhere after a password change
        { sql: "DELETE FROM sessions WHERE userId = ?", args: [userId] },
      ],
      "write"
    );

    return NextResponse.json({
      success: true,
      message: "Password reset successful. You can now login.",
    });
  } catch (error) {
    console.error("RESET PASSWORD API ERROR:", error);

    return NextResponse.json(
      { message: "Server error while resetting password" },
      { status: 500 }
    );
  }
}
