import { randomUUID } from "node:crypto";
import { createSession } from "./gateway";
import type { Session } from "./types";

const MAX_SESSIONS = 80;

const globalStore = globalThis as typeof globalThis & {
  tapSessions?: Map<string, { session: Session; updatedAt: number }>;
};

const sessions =
  globalStore.tapSessions ??
  (globalStore.tapSessions = new Map<string, { session: Session; updatedAt: number }>());

function prune(): void {
  if (sessions.size < MAX_SESSIONS) return;
  const oldest = [...sessions.entries()].sort((a, b) => a[1].updatedAt - b[1].updatedAt);
  const drop = oldest.slice(0, sessions.size - MAX_SESSIONS + 1);
  for (const [id] of drop) sessions.delete(id);
}

export function createStoredSession(): { id: string; session: Session } {
  prune();
  const id = randomUUID();
  const session = createSession();
  sessions.set(id, { session, updatedAt: Date.now() });
  return { id, session };
}

export function readStoredSession(id: string): Session | null {
  return sessions.get(id)?.session ?? null;
}

export function writeStoredSession(id: string, session: Session): boolean {
  if (!sessions.has(id)) return false;
  sessions.set(id, { session, updatedAt: Date.now() });
  return true;
}

export function isSessionId(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}
