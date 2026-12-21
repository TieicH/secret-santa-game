import { randomInt } from "node:crypto";

function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Bipartite matching over shuffled candidates: finds an assignment whenever one exists,
 * so `null` means the exclusions really are impossible to satisfy.
 */
export function draw(
  playerIds: readonly string[],
  exclusions: readonly (readonly [string, string])[],
): Map<string, string> | null {
  const blocked = new Set(exclusions.flatMap(([a, b]) => [`${a}:${b}`, `${b}:${a}`]));
  const candidates = new Map(
    playerIds.map((giver) => [
      giver,
      shuffle(playerIds.filter((r) => r !== giver && !blocked.has(`${giver}:${r}`))),
    ]),
  );
  const giverOf = new Map<string, string>();

  const assign = (giver: string, visited: Set<string>): boolean => {
    for (const receiver of candidates.get(giver)!) {
      if (visited.has(receiver)) continue;
      visited.add(receiver);
      const current = giverOf.get(receiver);
      if (current === undefined || assign(current, visited)) {
        giverOf.set(receiver, giver);
        return true;
      }
    }
    return false;
  };

  for (const giver of shuffle(playerIds)) {
    if (!assign(giver, new Set())) return null;
  }
  return new Map([...giverOf].map(([receiver, giver]) => [giver, receiver]));
}
