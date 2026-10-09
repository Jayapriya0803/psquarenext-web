import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { deleteSession, SESSION_COOKIE } from "@/lib/auth";

export async function GET() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) await deleteSession(token);

  const response = NextResponse.json({ success: true });

  response.cookies.set(SESSION_COOKIE, "", {
    expires: new Date(0),
    path: "/",
  });

  return response;
}
