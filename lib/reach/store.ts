import {
  createUniverse,
  decideReach,
  reach,
  viewFor,
  type UniverseState,
} from "./engine";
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

function save(next: UniverseState, personId: PersonId): UniverseView {
  globalStore.__billionUniverse = next;
  return viewFor(next, personId);
}

function viewer(personId: string): PersonId {
  return isPersonId(personId) ? personId : "you";
}

export function readUniverse(personId = "you"): UniverseView {
  return viewFor(state(), viewer(personId));
}

export function resetUniverse(personId = "mira"): UniverseView {
  const next = createUniverse();
  globalStore.__billionUniverse = next;
  return viewFor(next, viewer(personId));
}

export async function submitAsk(
  personId: string,
  ask: string,
): Promise<{ universe: UniverseView; error?: string }> {
  if (!isPersonId(personId)) {
    return { universe: readUniverse(), error: "personId must be you, mira, ken, or ruth." };
  }
  if (typeof ask !== "string" || ask.trim().length === 0) {
    return { universe: readUniverse(personId), error: "Ask the universe." };
  }
  if (ask.length > 280) {
    return { universe: readUniverse(personId), error: "Keep the ask to 280 characters." };
  }
  const next = await reach(state(), personId, ask);
  return { universe: save(next.state, personId) };
}

export async function submitDecision(
  personId: string,
  reachId: string,
  approve: boolean,
): Promise<{ universe: UniverseView; error?: string }> {
  if (!isPersonId(personId)) {
    return { universe: readUniverse(), error: "personId must be you, mira, ken, or ruth." };
  }
  try {
    const next = await decideReach(state(), personId as PersonId, reachId, approve);
    return { universe: save(next.state, personId) };
  } catch (error) {
    return {
      universe: readUniverse(personId),
      error: error instanceof Error ? error.message : "The decision could not be saved.",
    };
  }
}
