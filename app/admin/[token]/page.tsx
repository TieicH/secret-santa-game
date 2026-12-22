import { asc, eq, inArray } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { ChatsReveal } from "@/components/chats-reveal";
import { CopyButton } from "@/components/copy-button";
import { GameFields } from "@/components/game-fields";
import { PairsReveal } from "@/components/pairs-reveal";
import { Switch } from "@/components/switch";
import { WishList } from "@/components/wish-list";
import { db } from "@/db/client";
import { exclusions, games, players, wishes } from "@/db/schema";
import { formatDate, formatRange } from "@/lib/format";
import {
  addExclusion,
  addPlayer,
  cancelDraw,
  deleteGame,
  getPairs,
  getThreads,
  removeExclusion,
  removePlayer,
  renamePlayer,
  resetAccess,
  runDraw,
  setAllowMessageDelete,
  setAllowSharedLinks,
  updateGame,
} from "./actions";

export default async function AdminPage({ params }: PageProps<"/admin/[token]">) {
  const { token } = await params;
  const [game] = await db.select().from(games).where(eq(games.adminToken, token));
  if (!game) notFound();

  const roster = await db
    .select({
      id: players.id,
      name: players.name,
      inviteToken: players.inviteToken,
      sessionHash: players.sessionHash,
      seenAt: players.seenAt,
    })
    .from(players)
    .where(eq(players.gameId, game.id))
    .orderBy(asc(players.createdAt));
  const wishRows = await db
    .select({ wish: wishes })
    .from(wishes)
    .innerJoin(players, eq(players.id, wishes.playerId))
    .where(eq(players.gameId, game.id))
    .orderBy(asc(wishes.createdAt));
  const wishesByPlayer = Map.groupBy(
    wishRows.map((row) => row.wish),
    (wish) => wish.playerId,
  );
  const wishCount = (playerId: string) => {
    const total = wishesByPlayer.get(playerId)?.length ?? 0;
    return total === 1 ? "1 deseo" : `${total} deseos`;
  };
  const pairs = await db
    .select()
    .from(exclusions)
    .where(inArray(exclusions.playerA, roster.map((player) => player.id)));

  const requestHeaders = await headers();
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "http";
  const origin = `${protocol}://${requestHeaders.get("host")}`;
  const nameOf = new Map(roster.map((player) => [player.id, player.name]));
  const drawn = Boolean(game.drawnAt);

  return (
    <>
      <header className="flex flex-col gap-2">
        <h1>{game.name}</h1>
        <p className="text-muted">
          {formatDate(game.eventDate)}. Regalos de{" "}
          {formatRange(game.minAmount, game.maxAmount, game.currency)}.
        </p>
        <p className="text-sm">
          Esta página es solo tuya. Guarda el link: es la única forma de volver a administrar el
          juego. <CopyButton text={`${origin}/admin/${token}`} label="Copiar link de admin" />
        </p>
      </header>

      <section className="card">
        <h2>Jugadores ({roster.length})</h2>
        {roster.length > 0 && (
          <ul className="divide-y divide-line">
            {roster.map((player) => {
              const invite = `${origin}/j/${player.inviteToken}`;
              const message = `Hola ${player.name}, este es tu link de ${game.name}. Es solo tuyo, no lo compartas: ${invite}`;
              const status = [
                player.sessionHash ? "Ya entró" : "No ha entrado",
                wishCount(player.id),
                drawn && (player.seenAt ? "vio su resultado" : "no ha visto su resultado"),
              ].filter(Boolean);
              return (
                <li key={player.id} className="flex flex-col gap-2 py-4">
                  <p className="font-medium break-words">{player.name}</p>
                  <p className="text-sm text-muted">{status.join(", ")}</p>
                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                    {player.sessionHash ? (
                      <ActionForm
                        action={resetAccess.bind(null, token)}
                        submit="Crear link nuevo"
                        confirm={`${player.name} perderá el acceso en su dispositivo actual y necesitará el link nuevo.`}
                        variant="link"
                      >
                        <input type="hidden" name="playerId" value={player.id} />
                      </ActionForm>
                    ) : (
                      <>
                        <a
                          className="btn-link"
                          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Enviar por WhatsApp
                        </a>
                      </>
                    )}
                    <CopyButton text={invite} label="Copiar link" />
                    {!drawn && (
                      <ActionForm
                        action={removePlayer.bind(null, token)}
                        submit="Quitar"
                        confirm={`¿Quitar a ${player.name} y su lista?`}
                        variant="link"
                      >
                        <input type="hidden" name="playerId" value={player.id} />
                      </ActionForm>
                    )}
                  </div>
                  <details key={player.name} className="text-sm">
                    <summary className="btn-link w-fit">Cambiar nombre</summary>
                    <ActionForm
                      action={renamePlayer.bind(null, token)}
                      submit="Guardar nombre"
                      className="mt-3 flex flex-col items-start gap-3"
                    >
                      <input type="hidden" name="playerId" value={player.id} />
                      <label className="field w-full">
                        Nombre nuevo
                        <input
                          name="name"
                          required
                          maxLength={40}
                          autoComplete="off"
                          defaultValue={player.name}
                        />
                      </label>
                    </ActionForm>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
        {!drawn && (
          <ActionForm
            action={addPlayer.bind(null, token)}
            submit="Agregar jugador"
            className="flex flex-col items-start gap-3"
          >
            <label className="field w-full">
              Nombre
              <input name="name" required maxLength={40} autoComplete="off" />
            </label>
          </ActionForm>
        )}
      </section>

      {roster.length > 0 && (
        <section className="card">
          <h2>Listas de deseos</h2>
          <p className="text-sm text-muted">Toca un nombre para ver qué pidió.</p>
          <ul className="divide-y divide-line">
            {roster.map((player) => {
              const list = wishesByPlayer.get(player.id);
              return (
                <li key={player.id} className="py-3">
                  {list ? (
                    <details>
                      <summary className="cursor-pointer break-words">
                        <span className="font-medium">{player.name}</span>{" "}
                        <span className="text-sm text-muted">{wishCount(player.id)}</span>
                      </summary>
                      <div className="pt-3">
                        <WishList items={list} />
                      </div>
                    </details>
                  ) : (
                    <p className="break-words">
                      <span className="font-medium">{player.name}</span>{" "}
                      <span className="text-sm text-muted">todavía no pidió nada</span>
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {(pairs.length > 0 || (!drawn && roster.length > 1)) && (
        <section className="card">
          <h2>No se pueden tocar</h2>
          <p className="text-sm text-muted">Por ejemplo, parejas. Aplica en ambos sentidos.</p>
          {pairs.length > 0 && (
            <ul className="divide-y divide-line">
              {pairs.map((pair) => (
                <li key={pair.playerA + pair.playerB} className="flex justify-between gap-4 py-3">
                  <span className="min-w-0 break-words">
                    {nameOf.get(pair.playerA)} y {nameOf.get(pair.playerB)}
                  </span>
                  {!drawn && (
                    <ActionForm
                      action={removeExclusion.bind(null, token)}
                      submit="Quitar"
                      variant="link"
                      className="text-sm"
                    >
                      <input type="hidden" name="playerA" value={pair.playerA} />
                      <input type="hidden" name="playerB" value={pair.playerB} />
                    </ActionForm>
                  )}
                </li>
              ))}
            </ul>
          )}
          {!drawn && (
            <ActionForm
              action={addExclusion.bind(null, token)}
              submit="Agregar exclusión"
              className="flex flex-col items-start gap-3"
            >
              <div className="grid w-full grid-cols-2 gap-3">
                {(["playerA", "playerB"] as const).map((field, index) => (
                  <label key={field} className="field">
                    {index === 0 ? "Persona" : "Con"}
                    <select name={field} required defaultValue="">
                      <option value="" disabled>
                        Elegir
                      </option>
                      {roster.map((player) => (
                        <option key={player.id} value={player.id}>
                          {player.name}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            </ActionForm>
          )}
        </section>
      )}

      <section className="card">
        <h2>Sorteo</h2>
        {drawn ? (
          <>
            <p>
              Listo. Cada persona abre su link y gira la ruleta para descubrir a quién le regala.
            </p>
            <PairsReveal load={getPairs.bind(null, token)} />
            <ChatsReveal load={getThreads.bind(null, token)} />
            <ActionForm
              action={cancelDraw.bind(null, token)}
              submit="Anular sorteo"
              confirm="Se borran todos los resultados, incluso los que ya se vieron, y los mensajes. Tendrás que sortear de nuevo."
              variant="link"
              className="flex flex-col items-start gap-3"
            />
          </>
        ) : (
          <>
            <p>
              Después del sorteo no podrás cambiar jugadores ni exclusiones sin anularlo. Las listas
              de deseos sí se pueden seguir editando.
            </p>
            <ActionForm
              action={runDraw.bind(null, token)}
              submit="Hacer el sorteo"
              className="flex flex-col items-start gap-3"
            />
          </>
        )}
      </section>

      <section className="card">
        <h2>Opciones</h2>
        <Switch
          label="Permitir abrir links en varios dispositivos"
          checked={game.allowSharedLinks}
          onChange={setAllowSharedLinks.bind(null, token)}
        />
        <p className="text-sm text-muted">
          Cada link entrará en cualquier celular o compu, no solo en el primero donde se abrió.
          Cualquiera que tenga un link podrá usarlo.
        </p>
        <Switch
          label="Permitir borrar mensajes"
          checked={game.allowMessageDelete}
          onChange={setAllowMessageDelete.bind(null, token)}
        />
        <p className="text-sm text-muted">
          Cada jugador podrá borrar los mensajes que envió. Se borran para los dos.
        </p>
      </section>

      <details className="card">
        <summary className="cursor-pointer font-medium">Editar nombre, fecha y montos</summary>
        <ActionForm
          action={updateGame.bind(null, token)}
          submit="Guardar cambios"
          className="mt-4 flex flex-col gap-4"
        >
          <GameFields game={game} />
        </ActionForm>
      </details>

      <section className="card">
        <h2>Eliminar juego</h2>
        <ActionForm
          action={deleteGame.bind(null, token)}
          submit="Eliminar juego"
          confirm="Se borran el juego, los jugadores, sus listas, el sorteo y los mensajes. Todos los links dejan de funcionar y no se puede deshacer."
          variant="link"
          className="flex flex-col items-start gap-3"
        />
      </section>
    </>
  );
}
