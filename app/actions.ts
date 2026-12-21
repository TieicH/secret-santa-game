"use server";

import { redirect } from "next/navigation";
import { db } from "@/db/client";
import { games } from "@/db/schema";
import type { ActionState } from "@/lib/action-state";
import { readGame } from "@/lib/game-input";
import { createToken } from "@/lib/tokens";

export async function createGame(_: ActionState, form: FormData): Promise<ActionState> {
  const input = readGame(form);
  if (!input.values) return { error: input.error };

  const adminToken = createToken();
  await db.insert(games).values({ ...input.values, adminToken });
  redirect(`/admin/${adminToken}`);
}
