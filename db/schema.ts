import { pgTable, serial, text, doublePrecision, timestamp, index } from "drizzle-orm/pg-core";

// One saved bill estimate. Each row belongs to the Netlify Identity user who saved it.
export const billHistory = pgTable(
  "bill_history",
  {
    id: serial().primaryKey(),
    userId: text("user_id").notNull(),
    month: text().notNull(), // billing month as YYYY-MM
    customerType: text("customer_type").notNull(),
    usage: doublePrecision().notNull(), // m³
    bill: doublePrecision().notNull(), // ₱
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("bill_history_user_created_idx").on(t.userId, t.createdAt)],
);
