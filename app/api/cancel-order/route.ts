import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }

    const { orderId } = await req.json();

    if (!orderId) {
      return NextResponse.json(
        { error: "Order ID missing" },
        { status: 400 }
      );
    }

    // Customers can only cancel their own pending orders.
    const client = await db();
    const res = await client.execute({
      sql: `UPDATE orders SET orderStatus = 'cancelled'
            WHERE id = ? AND userId = ? AND orderStatus = 'pending'`,
      args: [orderId, user.id],
    });

    if (!res.rowsAffected) {
      return NextResponse.json(
        { error: "Order not found or can no longer be cancelled" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Cancel order error:", error);
    return NextResponse.json(
      { error: "Failed to cancel order" },
      { status: 500 }
    );
  }
}
