import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { products } from "@/data/products";

const GST_RATE = 0.05; // matches the checkout page

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ message: "Login required" }, { status: 401 });
    }

    const body = await req.json();
    const requested: { productId: number; qty: number }[] = Array.isArray(body.items)
      ? body.items
      : [];

    // Rebuild every line from the product catalogue so prices can't be tampered with.
    const items = [];
    for (const { productId, qty } of requested) {
      const product = products.find((p) => p.id === Number(productId));
      const quantity = Number(qty);
      if (!product || !Number.isInteger(quantity) || quantity <= 0) {
        return NextResponse.json({ message: "Invalid cart item" }, { status: 400 });
      }
      items.push({
        productId: product.id,
        name: product.title,
        description: product.description,
        price: product.price,
        qty: quantity,
        unit: product.unit,
      });
    }

    if (!items.length) {
      return NextResponse.json({ message: "Cart is empty" }, { status: 400 });
    }

    const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const total = Math.round(subtotal * (1 + GST_RATE) * 100) / 100;

    const client = await db();

    /* 🚫 DUPLICATE ORDER PROTECTION: ignore a second order within 5 seconds */
    const recent = await client.execute({
      sql: `SELECT id FROM orders
            WHERE userId = ? AND createdAt > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-5 seconds')`,
      args: [user.id],
    });
    if (recent.rows.length) {
      return NextResponse.json({
        message: "Order already submitted. Please wait.",
      });
    }

    const inserted = await client.execute({
      sql: "INSERT INTO orders (userId, items, total, orderStatus) VALUES (?, ?, ?, 'pending')",
      args: [user.id, JSON.stringify(items), total],
    });

    return NextResponse.json({
      data: { id: Number(inserted.lastInsertRowid), items, total, orderStatus: "pending" },
    });
  } catch (err) {
    console.log("ORDER ERROR:", err);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
