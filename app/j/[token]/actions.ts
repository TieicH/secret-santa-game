"use server";

import { and, count, eq, isNull } from "drizzle-orm";
import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { db } from "@/db/client";
import { assignments, games, messages, players, wishes } from "@/db/schema";
import type { ActionState, SpinResult } from "@/lib/action-state";
import { getThreadId, type ChatRole } from "@/lib/chat";
import { readText } from "@/lib/game-input";
import { getPlayerAccess, sessionCookie } from "@/lib/player-session";
import { createToken, hashToken } from "@/lib/tokens";

const DENIED = "Este link ya no te da acceso. Pide uno nuevo a quien organiza.";
const MAX_WISHES = 30;
const MAX_MESSAGES = 500;

export async function enter(token: string): Promise<ActionState> {
  const session = createToken();
  const [player] = await db
    .update(players)
    .set({ sessionHash: hashToken(session) })
    .where(and(eq(players.inviteToken, token), isNull(players.sessionHash)))
    .returning({ id: players.id });

  if (player) {
    (await cookies()).set(sessionCookie(player.id), session, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  refresh();
  return {};
}

export async function spin(token: string): Promise<SpinResult> {
  const access = await getPlayerAccess(token);
  if (access.status !== "granted") return { error: DENIED };

  const [receiver] = await db
    .select({ name: players.name })
    .from(assignments)
    .innerJoin(players, eq(players.id, assignments.receiverId))
    .where(eq(assignments.giverId, access.player.id));
  if (!receiver) return { error: "El sorteo se anuló. Espera a que lo hagan de nuevo." };

  await db
    .update(players)
    .set({ seenAt: new Date() })
    .where(and(eq(players.id, access.player.id), isNull(players.seenAt)));
  return receiver;
}

export async function addWish(token: string, _: ActionState, form: FormData): Promise<ActionState> {
  const access = await getPlayerAccess(token);
  if (access.status !== "granted") return { error: DENIED };

  const text = readText(form, "text", 200);
  const url = readText(form, "url", 2000);
  if (!text) return { error: "Escribe qué te gustaría." };
  if (url && !(URL.canParse(url) && /^https?:$/.test(new URL(url).protocol)))
    return { error: "El link debe empezar con http:// o https://" };

  const [{ total }] = await db
    .select({ total: count() })
    .from(wishes)
    .where(eq(wishes.playerId, access.player.id));
  if (total >= MAX_WISHES) return { error: `El máximo es ${MAX_WISHES} deseos.` };

  await db.insert(wishes).values({
    playerId: access.player.id,
    text,
    url: url || null,
    notes: readText(form, "notes", 500) || null,
  });
  refresh();
  return {};
}

export async function removeWish(
  token: string,
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const access = await getPlayerAccess(token);
  if (access.status !== "granted") return { error: DENIED };

  await db
    .delete(wishes)
    .where(
      and(eq(wishes.id, readText(form, "wishId", 36)), eq(wishes.playerId, access.player.id)),
    );
  refresh();
  return {};
}

export async function sendMessage(
  token: string,
  role: ChatRole,
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const access = await getPlayerAccess(token);
  if (access.status !== "granted") return { error: DENIED };

  const body = readText(form, "body", 500);
  if (!body) return { error: "Escribe un mensaje." };

  const threadId = await getThreadId(access.player.id, role);
  if (!threadId) return { error: "El sorteo se anuló. Espera a que lo hagan de nuevo." };

  const [{ total }] = await db
    .select({ total: count() })
    .from(messages)
    .where(eq(messages.giverId, threadId));
  if (total >= MAX_MESSAGES) return { error: "Este chat ya llegó a su límite de mensajes." };

  await db.insert(messages).values({ giverId: threadId, fromGiver: role === "giver", body });
  refresh();
  return {};
}

export async function removeMessage(
  token: string,
  role: ChatRole,
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const access = await getPlayerAccess(token);
  if (access.status !== "granted") return { error: DENIED };

  const [game] = await db
    .select({ allowMessageDelete: games.allowMessageDelete })
    .from(games)
    .where(eq(games.id, access.player.gameId));
  if (!game.allowMessageDelete) return { error: "Quien organiza desactivó borrar mensajes." };

  const threadId = await getThreadId(access.player.id, role);
  if (threadId) {
    await db
      .delete(messages)
      .where(
        and(
          eq(messages.id, readText(form, "messageId", 36)),
          eq(messages.giverId, threadId),
          eq(messages.fromGiver, role === "giver"),
        ),
      );
  }
  refresh();
  return {};
}
