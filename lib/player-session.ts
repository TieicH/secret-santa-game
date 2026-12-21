import "server-only";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db/client";
import { players } from "@/db/schema";
import { matchesHash } from "./tokens";

export const sessionCookie = (playerId: string) => `amigo_${playerId}`;

export async function getPlayerAccess(inviteToken: string) {
  const [player] = await db.select().from(players).where(eq(players.inviteToken, inviteToken));
  if (!player) return { status: "unknown" as const };
  if (!player.sessionHash) return { status: "unclaimed" as const, player };

  const session = (await cookies()).get(sessionCookie(player.id))?.value;
  return session && matchesHash(session, player.sessionHash)
    ? { status: "granted" as const, player }
    : { status: "denied" as const, player };
}
