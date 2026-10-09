import type { ResultSet } from "@libsql/client";
import { rowsOf } from "./db";

export type Order = {
  id: number;
  orderStatus: string;
  total: number;
  createdAt: string;
  items: { productId: number; name: string; description: string; price: number; qty: number; unit: string }[];
};

/** Rows from `SELECT id, items, total, orderStatus, createdAt FROM orders` → API shape. */
export function ordersOf(res: ResultSet): Order[] {
  return rowsOf<Omit<Order, "items"> & { items: string }>(res).map((o) => ({
    ...o,
    items: JSON.parse(o.items),
  }));
}
