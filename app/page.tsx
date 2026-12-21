import { ActionForm } from "@/components/action-form";
import { GameFields } from "@/components/game-fields";
import { createGame } from "./actions";

export default function Home() {
  return (
    <>
      <header className="flex flex-col gap-2">
        <h1>Amigo secreto</h1>
        <p className="text-muted">
          Crea el juego, manda un link a cada persona y haz el sorteo. Nadie necesita registrarse.
        </p>
      </header>
      <ActionForm action={createGame} submit="Crear juego" className="card">
        <GameFields />
      </ActionForm>
    </>
  );
}
