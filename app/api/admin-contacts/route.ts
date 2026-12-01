import { NextResponse } from "next/server";
import { db, rowsOf } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (user?.role !== "admin") {
      return NextResponse.json({ message: "Admins only" }, { status: 403 });
    }

    const client = await db();
    const res = await client.execute(
      "SELECT id, name, companyname, mobileno, message, createdAt FROM contacts ORDER BY id DESC"
    );
    return NextResponse.json(rowsOf(res));
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { message: "Error loading contact messages" },
      { status: 500 }
    );
  }
}
