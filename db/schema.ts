import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export const games = pgTable(
  "games",
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    eventDate: date("event_date").notNull(),
    minAmount: integer("min_amount").notNull(),
    maxAmount: integer("max_amount").notNull(),
    currency: text().notNull(),
    adminToken: text("admin_token").notNull().unique(),
    drawnAt: timestamp("drawn_at", { withTimezone: true }),
    allowMessageDelete: boolean("allow_message_delete").notNull().default(false),
    allowSharedLinks: boolean("allow_shared_links").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("games_amounts", sql`${t.minAmount} >= 0 and ${t.maxAmount} >= ${t.minAmount}`)],
);

export const players = pgTable(
  "players",
  {
    id: uuid().primaryKey().defaultRandom(),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    name: text().notNull(),
    inviteToken: text("invite_token").notNull().unique(),
    sessionHash: text("session_hash"),
    seenAt: timestamp("seen_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("players_game_name").on(t.gameId, t.name)],
);

export const wishes = pgTable(
  "wishes",
  {
    id: uuid().primaryKey().defaultRandom(),
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    text: text().notNull(),
    url: text(),
    notes: text(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("wishes_player").on(t.playerId)],
);

export const exclusions = pgTable(
  "exclusions",
  {
    playerA: uuid("player_a")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    playerB: uuid("player_b")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.playerA, t.playerB] }),
    check("exclusions_ordered", sql`${t.playerA} < ${t.playerB}`),
  ],
);

export const assignments = pgTable(
  "assignments",
  {
    giverId: uuid("giver_id")
      .primaryKey()
      .references(() => players.id, { onDelete: "cascade" }),
    receiverId: uuid("receiver_id")
      .notNull()
      .unique()
      .references(() => players.id, { onDelete: "cascade" }),
  },
  (t) => [check("assignments_not_self", sql`${t.giverId} <> ${t.receiverId}`)],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid().primaryKey().defaultRandom(),
    giverId: uuid("giver_id")
      .notNull()
      .references(() => assignments.giverId, { onDelete: "cascade" }),
    fromGiver: boolean("from_giver").notNull(),
    body: text().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("messages_thread").on(t.giverId, t.createdAt)],
);
