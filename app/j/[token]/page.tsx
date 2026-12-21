import { and, asc, eq, ne } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Chat } from "@/components/chat";
import { LiveUpdates } from "@/components/live-updates";
import { Wheel } from "@/components/wheel";
import { WishList } from "@/components/wish-list";
import { db } from "@/db/client";
import { assignments, games, players, wishes } from "@/db/schema";
import { getChat } from "@/lib/chat";
import { formatDate, formatRange } from "@/lib/format";
import { getPlayerAccess } from "@/lib/player-session";
import { addWish, enter, removeWish, sendMessage, spin } from "./actions";

const wishesOf = (playerId: string) =>
  db.select().from(wishes).where(eq(wishes.playerId, playerId)).orderBy(asc(wishes.createdAt));

async function getReceiver(giverId: string) {
  const [receiver] = await db
    .select({ id: players.id, name: players.name })
    .from(assignments)
    .innerJoin(players, eq(players.id, assignments.receiverId))
    .where(eq(assignments.giverId, giverId));
  return receiver && { name: receiver.name, wishes: await wishesOf(receiver.id) };
}

async function getOtherNames(player: typeof players.$inferSelect) {
  const others = await db
    .select({ name: players.name })
    .from(players)
    .where(and(eq(players.gameId, player.gameId), ne(players.id, player.id)))
    .orderBy(asc(players.name));
  return others.map((other) => other.name);
}

export default async function PlayerPage({ params }: PageProps<"/j/[token]">) {
  const { token } = await params;
  const access = await getPlayerAccess(token);
  if (access.status === "unknown") notFound();

  if (access.status === "denied") {
    return (
      <>
        <h1>Este link ya se abrió en otro dispositivo</h1>
        <p>
          Cada link funciona solo en el primer navegador donde se usa. Ábrelo allí, o pide un link
          nuevo a quien organiza el juego.
        </p>
      </>
    );
  }

  const { player } = access;
  const [game] = await db.select().from(games).where(eq(games.id, player.gameId));

  if (access.status === "unclaimed") {
    return (
      <>
        <h1>Hola, {player.name}</h1>
        <p>
          Te invitaron a jugar amigo secreto en {game.name}. El link quedará asociado a este
          dispositivo, así que entra desde el que vayas a usar siempre.
        </p>
        <LiveUpdates signal={0} poll={false} />
        <ActionForm action={enter.bind(null, token)} submit="Entrar" />
      </>
    );
  }

  const myWishes = await wishesOf(player.id);
  const receiver = game.drawnAt && player.seenAt ? await getReceiver(player.id) : null;
  const chats = receiver && {
    asGiver: await getChat(player.id, "giver"),
    asReceiver: await getChat(player.id, "receiver"),
  };
  const incoming = chats
    ? [...chats.asGiver, ...chats.asReceiver].filter((message) => !message.mine).length
    : 0;
  const wheelNames = game.drawnAt && !receiver ? await getOtherNames(player) : [];

  return (
    <>
      <LiveUpdates
        signal={(game.drawnAt ? 1 : 0) + incoming}
        poll={!game.drawnAt || Boolean(receiver)}
      />
      <header className="flex flex-col gap-2">
        <h1>Hola, {player.name}</h1>
        <p className="text-muted">
          {game.name}, {formatDate(game.eventDate)}. Regalos de{" "}
          {formatRange(game.minAmount, game.maxAmount, game.currency)}.
        </p>
      </header>

      <section className="flex flex-col items-start gap-4 rounded-xl bg-pine p-6 text-white">
        {receiver ? (
          <>
            <p>Le regalas a</p>
            <p className="font-display text-5xl leading-tight break-words">{receiver.name}</p>
            <div className="w-full rounded-lg bg-card px-4 py-2 text-ink">
              {receiver.wishes.length > 0 ? (
                <WishList items={receiver.wishes} />
              ) : (
                <p className="py-2">Todavía no ha puesto nada en su lista. Vuelve más tarde.</p>
              )}
            </div>
          </>
        ) : game.drawnAt ? (
          <>
            <h2>Llegó la hora del sorteo</h2>
            <p>Que nadie mire tu pantalla. Gira y descubre a quién le regalas.</p>
            <Wheel names={wheelNames} spin={spin.bind(null, token)} />
          </>
        ) : (
          <>
            <h2>Todavía no hay sorteo</h2>
            <p>Mientras tanto, arma tu lista. Vuelve a este link para ver a quién le regalas.</p>
          </>
        )}
      </section>

      {receiver && chats && (
        <>
          <Chat
            title={`Escríbele a ${receiver.name}`}
            hint="Te verá como “Tu amigo secreto”. No firmes ni des pistas."
            otherName={receiver.name}
            messages={chats.asGiver}
            send={sendMessage.bind(null, token, "giver")}
          />
          <Chat
            title="Tu amigo secreto"
            hint="Habla con quien te regala, sin saber quién es."
            otherName="Tu amigo secreto"
            messages={chats.asReceiver}
            send={sendMessage.bind(null, token, "receiver")}
          />
        </>
      )}

      <section className="card">
        <h2>Mi lista de deseos</h2>
        <p className="text-sm text-muted">Solo la verá la persona que te regala.</p>
        {myWishes.length > 0 && (
          <WishList
            items={myWishes}
            renderAction={(wish) => (
              <ActionForm
                action={removeWish.bind(null, token)}
                submit="Quitar"
                variant="link"
                className="text-sm"
              >
                <input type="hidden" name="wishId" value={wish.id} />
              </ActionForm>
            )}
          />
        )}
        <ActionForm
          action={addWish.bind(null, token)}
          submit="Agregar a mi lista"
          className="flex flex-col items-start gap-3"
        >
          <label className="field w-full">
            Qué te gustaría
            <input name="text" required maxLength={200} autoComplete="off" />
          </label>
          <label className="field w-full">
            Link (opcional)
            <input name="url" type="url" maxLength={2000} placeholder="https://" />
          </label>
          <label className="field w-full">
            Talla, color, alergias u otros detalles (opcional)
            <textarea name="notes" rows={2} maxLength={500} />
          </label>
        </ActionForm>
      </section>
    </>
  );
}
