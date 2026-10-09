import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ordersOf } from "@/lib/orders";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (user?.role !== "admin") {
      return NextResponse.json({ message: "Admins only" }, { status: 403 });
    }

    const client = await db();
    const res = await client.execute(
      "SELECT id, items, total, orderStatus, createdAt FROM orders ORDER BY id DESC"
    );

    return NextResponse.json(ordersOf(res));
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { message: "Error loading orders" },
      { status: 500 }
    );
  }
}
