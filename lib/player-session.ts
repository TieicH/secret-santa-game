import "server-only";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db/client";
import { games, players } from "@/db/schema";
import { matchesHash } from "./tokens";

export const sessionCookie = (playerId: string) => `amigo_${playerId}`;

export async function getPlayerAccess(inviteToken: string) {
  const [row] = await db
    .select({ player: players, allowSharedLinks: games.allowSharedLinks })
    .from(players)
    .innerJoin(games, eq(games.id, players.gameId))
    .where(eq(players.inviteToken, inviteToken));
  if (!row) return { status: "unknown" as const };
  const { player } = row;
  if (!player.sessionHash) return { status: "unclaimed" as const, player };
  if (row.allowSharedLinks) return { status: "granted" as const, player };

  const session = (await cookies()).get(sessionCookie(player.id))?.value;
  return session && matchesHash(session, player.sessionHash)
    ? { status: "granted" as const, player }
    : { status: "denied" as const, player };
}
