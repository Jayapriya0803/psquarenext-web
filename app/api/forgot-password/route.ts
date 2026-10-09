import { createHash, randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { mailConfigured, sendMail } from "@/lib/mailer";

const RESET_TTL_MS = 60 * 60 * 1000; // 1 hour

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = body.email?.trim().toLowerCase();

    if (!email) {
      return NextResponse.json(
        { message: "Email is required" },
        { status: 400 }
      );
    }

    if (process.env.NODE_ENV === "production" && !mailConfigured) {
      console.error("FORGOT PASSWORD: SMTP_HOST/SMTP_USER/SMTP_PASS not set");
      return NextResponse.json(
        { message: "Password reset is not available right now" },
        { status: 500 }
      );
    }

    const client = await db();
    const res = await client.execute({
      sql: "SELECT id FROM users WHERE email = ?",
      args: [email],
    });

    // Same reply whether or not the email exists, so accounts can't be probed.
    if (res.rows.length) {
      const code = randomBytes(32).toString("hex");
      await client.execute({
        sql: "UPDATE users SET resetToken = ?, resetExpires = ? WHERE id = ?",
        args: [
          createHash("sha256").update(code).digest("hex"),
          Date.now() + RESET_TTL_MS,
          res.rows[0].id,
        ],
      });

      const appUrl = process.env.APP_URL || new URL(req.url).origin;
      await sendMail(
        email,
        "Reset your P Square Enterprises password",
        `Use this link to reset your password (valid for 1 hour):\n\n${appUrl}/reset-password?code=${code}\n\nIf you didn't ask for this, you can ignore this email.`
      );
    }

    return NextResponse.json({
      success: true,
      message: "Reset link sent to your email",
    });
  } catch (error) {
    console.error("FORGOT PASSWORD ERROR:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
