"use server";

import { and, asc, eq, inArray, ne } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db/client";
import { assignments, exclusions, games, messages, players } from "@/db/schema";
import type { ActionState, Pair, Thread } from "@/lib/action-state";
import { draw } from "@/lib/draw";
import { readGame, readText } from "@/lib/game-input";
import { createToken } from "@/lib/tokens";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Game = typeof games.$inferSelect;

const LOCKED = "El sorteo ya se hizo. Anúlalo para cambiar esto.";

// The row lock serializes admin changes, so nobody can be added or removed mid-draw.
async function withGame(
  adminToken: string,
  run: (tx: Tx, game: Game) => Promise<ActionState>,
): Promise<ActionState> {
  const result = await db.transaction(async (tx) => {
    const [game] = await tx
      .select()
      .from(games)
      .where(eq(games.adminToken, adminToken))
      .for("update");
    return game ? run(tx, game) : { error: "Este juego no existe." };
  });
  refresh();
  return result;
}

const playerIdsOf = async (tx: Tx, gameId: string) =>
  (await tx.select({ id: players.id }).from(players).where(eq(players.gameId, gameId))).map(
    (player) => player.id,
  );

export async function updateGame(token: string, _: ActionState, form: FormData) {
  return withGame(token, async (tx, game) => {
    const input = readGame(form);
    if (!input.values) return { error: input.error };
    await tx.update(games).set(input.values).where(eq(games.id, game.id));
    return {};
  });
}

export async function setAllowMessageDelete(token: string, allowMessageDelete: boolean) {
  return withGame(token, async (tx, game) => {
    await tx.update(games).set({ allowMessageDelete }).where(eq(games.id, game.id));
    return {};
  });
}

export async function setAllowSharedLinks(token: string, allowSharedLinks: boolean) {
  return withGame(token, async (tx, game) => {
    await tx.update(games).set({ allowSharedLinks }).where(eq(games.id, game.id));
    return {};
  });
}

export async function addPlayer(token: string, _: ActionState, form: FormData) {
  return withGame(token, async (tx, game) => {
    if (game.drawnAt) return { error: LOCKED };
    const name = readText(form, "name", 40);
    if (!name) return { error: "Escribe un nombre." };
    const added = await tx
      .insert(players)
      .values({ gameId: game.id, name, inviteToken: createToken() })
      .onConflictDoNothing()
      .returning({ id: players.id });
    return added.length ? {} : { error: `Ya hay alguien llamado ${name}.` };
  });
}

export async function renamePlayer(token: string, _: ActionState, form: FormData) {
  return withGame(token, async (tx, game) => {
    const playerId = readText(form, "playerId", 36);
    const name = readText(form, "name", 40);
    if (!name) return { error: "Escribe un nombre." };
    const [taken] = await tx
      .select({ id: players.id })
      .from(players)
      .where(and(eq(players.gameId, game.id), eq(players.name, name), ne(players.id, playerId)));
    if (taken) return { error: `Ya hay alguien llamado ${name}.` };
    await tx
      .update(players)
      .set({ name })
      .where(and(eq(players.id, playerId), eq(players.gameId, game.id)));
    return {};
  });
}

export async function removePlayer(token: string, _: ActionState, form: FormData) {
  return withGame(token, async (tx, game) => {
    if (game.drawnAt) return { error: LOCKED };
    await tx
      .delete(players)
      .where(and(eq(players.id, readText(form, "playerId", 36)), eq(players.gameId, game.id)));
    return {};
  });
}

export async function resetAccess(token: string, _: ActionState, form: FormData) {
  return withGame(token, async (tx, game) => {
    await tx
      .update(players)
      .set({ inviteToken: createToken(), sessionHash: null })
      .where(and(eq(players.id, readText(form, "playerId", 36)), eq(players.gameId, game.id)));
    return {};
  });
}

export async function addExclusion(token: string, _: ActionState, form: FormData) {
  return withGame(token, async (tx, game) => {
    if (game.drawnAt) return { error: LOCKED };
    const [playerA, playerB] = [
      readText(form, "playerA", 36),
      readText(form, "playerB", 36),
    ].sort();
    if (playerA === playerB) return { error: "Elige dos personas distintas." };
    const ids = await playerIdsOf(tx, game.id);
    if (!ids.includes(playerA) || !ids.includes(playerB)) return { error: "Elige dos personas." };
    await tx.insert(exclusions).values({ playerA, playerB }).onConflictDoNothing();
    return {};
  });
}

export async function removeExclusion(token: string, _: ActionState, form: FormData) {
  return withGame(token, async (tx, game) => {
    if (game.drawnAt) return { error: LOCKED };
    const ids = await playerIdsOf(tx, game.id);
    const playerA = readText(form, "playerA", 36);
    if (!ids.includes(playerA)) return { error: "Esa exclusión no existe." };
    await tx
      .delete(exclusions)
      .where(
        and(
          eq(exclusions.playerA, playerA),
          eq(exclusions.playerB, readText(form, "playerB", 36)),
        ),
      );
    return {};
  });
}

export async function runDraw(token: string) {
  return withGame(token, async (tx, game) => {
    if (game.drawnAt) return { error: LOCKED };
    const ids = await playerIdsOf(tx, game.id);
    if (ids.length < 3) return { error: "Se necesitan al menos 3 jugadores." };
    const pairs = await tx.select().from(exclusions).where(inArray(exclusions.playerA, ids));
    const result = draw(
      ids,
      pairs.map((pair) => [pair.playerA, pair.playerB] as const),
    );
    if (!result)
      return { error: "Con estas exclusiones no hay sorteo posible. Quita alguna o suma jugadores." };

    await tx
      .insert(assignments)
      .values([...result].map(([giverId, receiverId]) => ({ giverId, receiverId })));
    await tx.update(games).set({ drawnAt: new Date() }).where(eq(games.id, game.id));
    return {};
  });
}

export async function cancelDraw(token: string) {
  return withGame(token, async (tx, game) => {
    const ids = await playerIdsOf(tx, game.id);
    await tx.delete(assignments).where(inArray(assignments.giverId, ids));
    await tx.update(players).set({ seenAt: null }).where(eq(players.gameId, game.id));
    await tx.update(games).set({ drawnAt: null }).where(eq(games.id, game.id));
    return {};
  });
}

export async function getPairs(token: string): Promise<Pair[]> {
  const giver = alias(players, "giver");
  const receiver = alias(players, "receiver");
  return db
    .select({ giver: giver.name, receiver: receiver.name })
    .from(assignments)
    .innerJoin(giver, eq(giver.id, assignments.giverId))
    .innerJoin(receiver, eq(receiver.id, assignments.receiverId))
    .innerJoin(games, eq(games.id, giver.gameId))
    .where(eq(games.adminToken, token))
    .orderBy(asc(giver.name));
}

export async function getThreads(token: string): Promise<Thread[]> {
  const giver = alias(players, "giver");
  const receiver = alias(players, "receiver");
  const rows = await db
    .select({
      giver: giver.name,
      receiver: receiver.name,
      id: messages.id,
      body: messages.body,
      fromGiver: messages.fromGiver,
    })
    .from(messages)
    .innerJoin(assignments, eq(assignments.giverId, messages.giverId))
    .innerJoin(giver, eq(giver.id, assignments.giverId))
    .innerJoin(receiver, eq(receiver.id, assignments.receiverId))
    .innerJoin(games, eq(games.id, giver.gameId))
    .where(eq(games.adminToken, token))
    .orderBy(asc(giver.name), asc(messages.createdAt));
  return [...Map.groupBy(rows, (row) => row.giver).values()].map((thread) => ({
    giver: thread[0].giver,
    receiver: thread[0].receiver,
    messages: thread.map(({ id, body, fromGiver }) => ({ id, body, fromGiver })),
  }));
}

export async function deleteGame(token: string): Promise<ActionState> {
  await db.delete(games).where(eq(games.adminToken, token));
  redirect("/");
}
