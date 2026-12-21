import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { WishList } from "@/components/wish-list";
import { db } from "@/db/client";
import { assignments, games, players, wishes } from "@/db/schema";
import { formatDate, formatRange } from "@/lib/format";
import { getPlayerAccess } from "@/lib/player-session";
import { addWish, enter, removeWish, reveal } from "./actions";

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
        <ActionForm action={enter.bind(null, token)} submit="Entrar" />
      </>
    );
  }

  const myWishes = await wishesOf(player.id);
  const receiver = game.drawnAt && player.seenAt ? await getReceiver(player.id) : null;

  return (
    <>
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
            <h2>El sorteo ya se hizo</h2>
            <p>Asegúrate de que nadie esté mirando tu pantalla.</p>
            <ActionForm
              action={reveal.bind(null, token)}
              submit="Ver a quién le regalo"
              className="[&_.btn]:bg-white [&_.btn]:text-pine"
            />
          </>
        ) : (
          <>
            <h2>Todavía no hay sorteo</h2>
            <p>Mientras tanto, arma tu lista. Vuelve a este link para ver a quién le regalas.</p>
          </>
        )}
      </section>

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
