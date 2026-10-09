import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ordersOf } from "@/lib/orders";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ message: "Not logged in" }, { status: 401 });
    }

    const client = await db();
    const res = await client.execute({
      sql: `SELECT id, items, total, orderStatus, createdAt
            FROM orders WHERE userId = ? ORDER BY id DESC`,
      args: [user.id],
    });

    return NextResponse.json(ordersOf(res));
  } catch (err) {
    console.error("MY ORDER ERROR:", err);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
