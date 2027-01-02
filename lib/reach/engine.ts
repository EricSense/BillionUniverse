import { discover } from "./discovery";
import { execute } from "./execution";
import { planIntention } from "./intelligence";
import { readIntention } from "./interface";
import { connect } from "./network";
import { PEOPLE, SERVICES, personById, snapshot, startingWorld } from "./universe";
import { verify } from "./verification";
import type {
  DigitalWorld,
  Person,
  PersonId,
  ReachOutcome,
  StepRecord,
  UniverseView,
} from "./types";

export interface UniverseState {
  world: DigitalWorld;
  outcomes: ReachOutcome[];
  pending: ReachOutcome | null;
  sequence: number;
}

export function createUniverse(): UniverseState {
  return {
    world: startingWorld(),
    outcomes: [],
    pending: null,
    sequence: 0,
  };
}

export function viewOf(state: UniverseState): UniverseView {
  return {
    world: state.world,
    people: PEOPLE,
    services: SERVICES,
    outcomes: state.outcomes,
    pending: state.pending,
  };
}

function closedWorld(state: UniverseState, person: Person): DigitalWorld {
  return {
    notice: person.canReadPublic ? state.world.notice : "",
    report: { id: "", title: "", body: "", filed: false },
    order: { id: "", status: "", destination: "" },
    ledger: [],
    recordedTotal: null,
    archive: {
      title: state.world.archive.title,
      body: "",
      open: person.canApprove ? state.world.archive.open : false,
    },
  };
}

export function viewFor(state: UniverseState, personId: PersonId): UniverseView {
  const person = personById(personId);
  if (!person) return viewOf(state);
  const outcomes = state.outcomes.filter(
    (item) =>
      item.personId === person.id ||
      (person.canApprove && item.plan.operation === "open-archive"),
  );
  const pending =
    state.pending && (state.pending.personId === person.id || person.canApprove)
      ? state.pending
      : null;
  return {
    world: person.canUseServices ? state.world : closedWorld(state, person),
    people: PEOPLE,
    services: SERVICES,
    outcomes,
    pending,
  };
}

function takeId(state: UniverseState): { state: UniverseState; id: string } {
  const sequence = state.sequence + 1;
  return {
    state: { ...state, sequence },
    id: `reach_${String(sequence).padStart(4, "0")}`,
  };
}

function remember(state: UniverseState, outcome: ReachOutcome): UniverseState {
  const withoutSame = state.outcomes.filter((item) => item.id !== outcome.id);
  return {
    ...state,
    outcomes: [outcome, ...withoutSame].slice(0, 12),
    pending: outcome.status === "pending" ? outcome : null,
  };
}

function outcome(id: string, partial: Omit<ReachOutcome, "id">): ReachOutcome {
  return { ...partial, id };
}

function steps(records: StepRecord[]): StepRecord[] {
  return records;
}

export async function reach(
  state: UniverseState,
  personId: PersonId,
  rawIntention: string,
): Promise<{ state: UniverseState; outcome: ReachOutcome }> {
  const person = personById(personId);
  if (!person) throw new Error("Unknown person.");

  const taken = takeId(state);
  state = taken.state;
  const id = taken.id;

  const intention = readIntention(rawIntention);
  const plan = planIntention(intention);
  const service = discover(plan);
  const before = snapshot(state.world, plan.operation);

  if (!intention || !plan.operation || !service || (plan.operation === "change-notice" && !plan.target)) {
    const result = outcome(id, {
      personId: person.id,
      personName: person.name,
      intention: intention || rawIntention,
      plan,
      steps: steps([
        { name: "discover", ok: false, detail: plan.summary },
        { name: "connect", ok: false, detail: "No connection was opened." },
        { name: "execute", ok: false, detail: "Nothing was executed." },
        { name: "return", ok: false, detail: "Nothing came back." },
        { name: "verify", ok: false, detail: "The ask remains unanswered." },
      ]),
      status: "unknown",
      accountable: "This universe could not find a capability for that ask. Nothing changed.",
      returned: "Nothing came back.",
      permissionUsed: "none",
      found: "No capability was found.",
      before: "The universe stayed as it was.",
      after: "The universe stayed as it was.",
      changed: false,
    });
    return {
      state: { ...state, outcomes: [result, ...state.outcomes].slice(0, 12) },
      outcome: result,
    };
  }

  const connection = connect(person, service, plan);

  if (connection.needsApproval) {
    if (state.pending) {
      const result = outcome(id, {
        personId: person.id,
        personName: person.name,
        intention,
        plan,
        steps: steps([
          { name: "discover", ok: true, detail: `Found ${service.name}.` },
          { name: "connect", ok: false, detail: "A restricted change is already waiting." },
          { name: "execute", ok: false, detail: "Nothing was executed." },
          { name: "return", ok: false, detail: "Nothing came back." },
          { name: "verify", ok: true, detail: "Permission was required before proceeding." },
        ]),
        status: "denied",
        accountable: "A restricted archive change is already waiting for the keeper. Nothing changed.",
        returned: "Nothing came back.",
        permissionUsed: "none",
        found: service.name,
        before: "The restricted archive stayed closed.",
        after: "The restricted archive stayed closed.",
        changed: false,
      });
      return {
        state: { ...state, outcomes: [result, ...state.outcomes].slice(0, 12) },
        outcome: result,
      };
    }

    const result = outcome(id, {
      personId: person.id,
      personName: person.name,
      intention,
      plan,
      steps: steps([
        { name: "discover", ok: true, detail: `Found ${service.name}.` },
        { name: "connect", ok: false, detail: connection.detail },
        { name: "execute", ok: false, detail: "Execution waits for permission." },
        { name: "return", ok: false, detail: "The archive has not returned a file." },
        { name: "verify", ok: true, detail: "Permission was required before proceeding." },
      ]),
      status: "pending",
      accountable: "Permission was required before this change. The archive stayed closed.",
      returned: "Nothing came back yet.",
      permissionUsed: connection.permissionUsed,
      found: service.name,
      before,
      after: before,
      changed: false,
    });
    return { state: remember({ ...state, pending: result }, result), outcome: result };
  }

  if (!connection.established) {
    const result = outcome(id, {
      personId: person.id,
      personName: person.name,
      intention,
      plan,
      steps: steps([
        { name: "discover", ok: true, detail: `Found ${service.name}.` },
        { name: "connect", ok: false, detail: connection.detail },
        { name: "execute", ok: false, detail: "Nothing was executed." },
        { name: "return", ok: false, detail: "Nothing came back." },
        { name: "verify", ok: true, detail: "The denial is the accountable outcome." },
      ]),
      status: "denied",
      accountable: `${connection.detail} Nothing changed.`,
      returned: "Nothing came back.",
      permissionUsed: connection.permissionUsed,
      found: service.name,
      before: "This capability stayed closed.",
      after: "This capability stayed closed.",
      changed: false,
    });
    return {
      state: { ...state, outcomes: [result, ...state.outcomes].slice(0, 12) },
      outcome: result,
    };
  }

  return finish(
    state,
    person,
    intention,
    plan,
    service.name,
    connection.permissionUsed,
    connection.detail,
    id,
  );
}

async function finish(
  state: UniverseState,
  person: Person,
  intention: string,
  plan: ReachOutcome["plan"],
  serviceName: string,
  permissionUsed: string,
  connectDetail: string,
  existingId?: string,
): Promise<{ state: UniverseState; outcome: ReachOutcome }> {
  const taken = existingId ? { state, id: existingId } : takeId(state);
  state = taken.state;
  const before = snapshot(state.world, plan.operation);
  const execution = await execute(state.world, plan);
  const verification = verify(plan, execution, execution.world);
  const after =
    plan.operation === "read-knowledge" || plan.operation === "lookup-repository"
      ? execution.ok
        ? execution.returned
        : "The real capability returned nothing."
      : snapshot(execution.world, plan.operation);
  const result = outcome(taken.id, {
    personId: person.id,
    personName: person.name,
    intention,
    plan,
    steps: steps([
      { name: "discover", ok: true, detail: `Found ${serviceName}.` },
      { name: "connect", ok: true, detail: connectDetail },
      {
        name: "execute",
        ok: execution.ok,
        detail: execution.ok ? execution.confirmation : "The operation was unsuccessful.",
      },
      { name: "return", ok: execution.ok, detail: execution.returned },
      { name: "verify", ok: verification.status !== "failed", detail: verification.detail },
    ]),
    status: verification.status,
    accountable: verification.detail,
    returned: execution.returned,
    permissionUsed,
    found: serviceName,
    before,
    after,
    changed: execution.changed,
  });

  return {
    state: remember({ ...state, world: execution.world, pending: null }, result),
    outcome: result,
  };
}

export async function decideReach(
  state: UniverseState,
  personId: PersonId,
  reachId: string,
  approve: boolean,
): Promise<{ state: UniverseState; outcome: ReachOutcome }> {
  const person = personById(personId);
  if (!person) throw new Error("Unknown person.");
  const pending = state.pending;
  if (!pending || pending.id !== reachId) {
    throw new Error("There is no waiting reach with that id.");
  }
  if (!person.canApprove) {
    throw new Error(`${person.name} cannot approve a restricted reach.`);
  }
  if (person.id === pending.personId) {
    throw new Error("The person who asked cannot approve their own reach.");
  }

  if (!approve) {
    const result: ReachOutcome = {
      ...pending,
      steps: [
        ...pending.steps.filter((step) => step.name !== "verify"),
        { name: "verify", ok: true, detail: `${person.name} refused the restricted change.` },
      ],
      status: "denied",
      accountable: `${person.name} refused the restricted change. The archive stayed closed.`,
      returned: "Nothing came back.",
      after: pending.before,
      changed: false,
    };
    return { state: remember({ ...state, pending: null }, result), outcome: result };
  }

  const asker = personById(pending.personId);
  if (!asker) throw new Error("The waiting reach is incomplete.");

  return finish(
    { ...state, pending: null },
    asker,
    pending.intention,
    pending.plan,
    "Restricted archive",
    "archive-approve",
    `${person.name} approved access for ${asker.name}.`,
    pending.id,
  );
}
