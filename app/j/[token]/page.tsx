import { and, asc, eq, ne } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Chat } from "@/components/chat";
import { Snow } from "@/components/festive";
import { LiveUpdates } from "@/components/live-updates";
import { Wheel } from "@/components/wheel";
import { WishList } from "@/components/wish-list";
import { Zone } from "@/components/zone";
import { db } from "@/db/client";
import { assignments, games, players, wishes } from "@/db/schema";
import { getChat } from "@/lib/chat";
import { formatDate, formatRange } from "@/lib/format";
import { getPlayerAccess } from "@/lib/player-session";
import { addWish, enter, removeMessage, removeWish, sendMessage, spin } from "./actions";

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
          Te invitaron a jugar amigo secreto en {game.name}.{" "}
          {game.allowSharedLinks
            ? "Este link es solo tuyo: no lo compartas."
            : "El link quedará asociado a este dispositivo, así que entra desde el que vayas a usar siempre."}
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

      {receiver && chats ? (
        <Zone tone="pine" label="Tú le regalas a" title={receiver.name}>
          <div className="flex flex-col gap-3">
            <h3>La lista de deseos de {receiver.name}</h3>
            {receiver.wishes.length > 0 ? (
              <>
                <p className="text-sm text-muted">Esto es lo que quiere. Elige algo de aquí y aciertas.</p>
                <WishList items={receiver.wishes} />
              </>
            ) : (
              <p>Todavía no ha puesto nada en su lista. Vuelve más tarde o pregúntale por aquí.</p>
            )}
          </div>
          <Chat
            title={`Chat con ${receiver.name}`}
            hint={`${receiver.name} no sabe que eres tú: te ve como “Tu amigo secreto”. No firmes ni des pistas. Quien organiza puede leer este chat.`}
            empty="Sin mensajes todavía. Puedes preguntarle por su talla o qué prefiere."
            otherName={receiver.name}
            submit={`Enviar a ${receiver.name}`}
            messages={chats.asGiver}
            send={sendMessage.bind(null, token, "giver")}
            remove={game.allowMessageDelete ? removeMessage.bind(null, token, "giver") : undefined}
          />
        </Zone>
      ) : (
        <section className="relative isolate flex flex-col items-start gap-4 rounded-xl bg-pine p-6 text-white">
          <Snow />
          {game.drawnAt ? (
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
      )}

      <Zone tone="berry" label="A ti te regala" title="Tu amigo secreto">
        {chats && (
          <Chat
            title="Chat con tu amigo secreto"
            hint="Esta persona sí sabe quién eres. Tú descubrirás quién es el día de la entrega. Quien organiza puede leer este chat."
            empty="Sin mensajes todavía. Si te escribe, aparecerá aquí."
            otherName="tu amigo secreto"
            submit="Enviar a mi amigo secreto"
            messages={chats.asReceiver}
            send={sendMessage.bind(null, token, "receiver")}
            remove={game.allowMessageDelete ? removeMessage.bind(null, token, "receiver") : undefined}
          />
        )}
        <div className="flex flex-col gap-3">
          <h3>Mi lista de deseos{myWishes.length > 0 && ` (${myWishes.length})`}</h3>
          <p className="text-sm text-muted">
            La ven la persona que te regala y quien organiza el juego.
          </p>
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
          <details open={myWishes.length === 0} className="rounded-lg bg-paper px-4 py-3">
            <summary className="cursor-pointer font-medium">Agregar un deseo</summary>
            <ActionForm
              action={addWish.bind(null, token)}
              submit="Agregar a mi lista"
              className="mt-3 flex flex-col items-start gap-3"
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
          </details>
        </div>
      </Zone>
    </>
  );
}
