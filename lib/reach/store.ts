import { createUniverse, decideReach, reach, viewOf, type UniverseState } from "./engine";
import { isPersonId } from "./universe";
import type { PersonId, UniverseView } from "./types";

const globalStore = globalThis as typeof globalThis & {
  __billionUniverse?: UniverseState;
};

function state(): UniverseState {
  if (!globalStore.__billionUniverse) {
    globalStore.__billionUniverse = createUniverse();
  }
  if (typeof globalStore.__billionUniverse.sequence !== "number") {
    globalStore.__billionUniverse = {
      ...globalStore.__billionUniverse,
      sequence: globalStore.__billionUniverse.outcomes.length,
    };
  }
  return globalStore.__billionUniverse;
}

function save(next: UniverseState): UniverseView {
  globalStore.__billionUniverse = next;
  return viewOf(next);
}

export function readUniverse(): UniverseView {
  return viewOf(state());
}

export function resetUniverse(): UniverseView {
  return save(createUniverse());
}

export function submitAsk(
  personId: string,
  ask: string,
): { universe: UniverseView; error?: string } {
  if (!isPersonId(personId)) {
    return { universe: readUniverse(), error: "personId must be mira, ken, or ruth." };
  }
  if (typeof ask !== "string" || ask.trim().length === 0) {
    return { universe: readUniverse(), error: "Express the change you want." };
  }
  if (ask.length > 280) {
    return { universe: readUniverse(), error: "Keep the change to 280 characters." };
  }
  const next = reach(state(), personId, ask);
  return { universe: save(next.state) };
}

export function submitDecision(
  personId: string,
  reachId: string,
  approve: boolean,
): { universe: UniverseView; error?: string } {
  if (!isPersonId(personId)) {
    return { universe: readUniverse(), error: "personId must be mira, ken, or ruth." };
  }
  try {
    const next = decideReach(state(), personId as PersonId, reachId, approve);
    return { universe: save(next.state) };
  } catch (error) {
    return {
      universe: readUniverse(),
      error: error instanceof Error ? error.message : "The decision could not be saved.",
    };
  }
}
