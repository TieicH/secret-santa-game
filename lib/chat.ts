import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { assignments, messages } from "@/db/schema";

export type ChatRole = "giver" | "receiver";
export type ChatMessage = { id: string; body: string; mine: boolean };

/** A thread is keyed by its giver. That id must never reach the receiver's browser. */
export async function getThreadId(playerId: string, role: ChatRole) {
  const [assignment] = await db
    .select({ giverId: assignments.giverId })
    .from(assignments)
    .where(eq(role === "giver" ? assignments.giverId : assignments.receiverId, playerId));
  return assignment?.giverId;
}

export async function getChat(playerId: string, role: ChatRole): Promise<ChatMessage[]> {
  const threadId = await getThreadId(playerId, role);
  if (!threadId) return [];
  const rows = await db
    .select()
    .from(messages)
    .where(eq(messages.giverId, threadId))
    .orderBy(asc(messages.createdAt));
  return rows.map(({ id, body, fromGiver }) => ({
    id,
    body,
    mine: fromGiver === (role === "giver"),
  }));
}
