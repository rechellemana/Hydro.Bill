import type { Config } from "@netlify/functions";
import { getUser, verifyRequestOrigin, AuthError } from "@netlify/identity";
import { desc, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { billHistory } from "../../db/schema.js";

const TYPES = ["Residential", "Commercial", "Institutional"];
const LIMIT = 12;

type Entry = { month: string; type: string; usage: number; bill: number; at?: number };

// Returns a clean entry, or null when the input is not a valid saved estimate.
function clean(e: any): Entry | null {
  if (!e || typeof e !== "object") return null;
  const usage = Number(e.usage), bill = Number(e.bill);
  if (typeof e.month !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(e.month)) return null;
  if (!TYPES.includes(e.type)) return null;
  if (!Number.isFinite(usage) || usage < 0 || usage > 1e7) return null;
  if (!Number.isFinite(bill) || bill < 0 || bill > 1e10) return null;
  const at = Number(e.at);
  return { month: e.month, type: e.type, usage, bill, at: Number.isFinite(at) && at > 0 && at <= Date.now() ? at : undefined };
}

function latest(userId: string) {
  return db
    .select({
      id: billHistory.id,
      month: billHistory.month,
      type: billHistory.customerType,
      usage: billHistory.usage,
      bill: billHistory.bill,
      createdAt: billHistory.createdAt,
    })
    .from(billHistory)
    .where(eq(billHistory.userId, userId))
    .orderBy(desc(billHistory.createdAt), desc(billHistory.id))
    .limit(LIMIT);
}

export default async (req: Request) => {
  const user = await getUser();
  if (!user) return Response.json({ error: "Log in to use your saved history." }, { status: 401 });

  try {
    if (req.method === "GET") return Response.json(await latest(user.id));

    // Writes are authenticated by cookie, so reject cross-site requests.
    verifyRequestOrigin(req);

    if (req.method === "POST") {
      const body = await req.json().catch(() => null);
      const raw = Array.isArray(body?.entries) ? body.entries.slice(0, LIMIT) : [body];
      const entries = raw.map(clean);
      if (!entries.length || entries.some((e: Entry | null) => !e)) {
        return Response.json({ error: "That estimate could not be saved." }, { status: 400 });
      }
      await db.insert(billHistory).values(
        (entries as Entry[]).map((e) => ({
          userId: user.id,
          month: e.month,
          customerType: e.type,
          usage: e.usage,
          bill: e.bill,
          ...(e.at ? { createdAt: new Date(e.at) } : {}),
        })),
      );
      return Response.json(await latest(user.id), { status: 201 });
    }

    if (req.method === "DELETE") {
      await db.delete(billHistory).where(eq(billHistory.userId, user.id));
      return Response.json([]);
    }

    return new Response("Method not allowed", { status: 405 });
  } catch (err) {
    if (err instanceof AuthError && err.status === 403) {
      return Response.json({ error: "Request blocked." }, { status: 403 });
    }
    console.error(err);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
};

export const config: Config = { path: "/api/history" };
