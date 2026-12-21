import { translate } from "./adapters";
import {
  ACTORS,
  DEVICES,
  HOME,
  OBJECT_ID,
  isActorId,
  isDeviceId,
  isModelId,
  zoneCenter,
} from "./catalog";
import { proposeWithHostedModel } from "./hosted";
import { parseIntent, planningTrace, speedLimit, type ParseFailure, type ParsedIntent } from "./planners";
import { evaluatePolicy } from "./policy";
import type {
  ActionState,
  ActorId,
  AuditEvent,
  CellWorld,
  DeviceId,
  FaultMode,
  ModelId,
  RunInput,
  SensorReading,
  Session,
  TapProposal,
  VerificationResult,
  ZoneId,
} from "./types";
import { TAP_VERSION } from "./types";

let sequence = 0;

export function resetIds(): void {
  sequence = 0;
}

function nextId(prefix: string): string {
  sequence += 1;
  return `${prefix}_${String(sequence).padStart(4, "0")}`;
}

function freshWorld(deviceId: DeviceId): CellWorld {
  const staging = zoneCenter("staging");
  return {
    deviceId,
    objectId: OBJECT_ID,
    objectZone: "staging",
    object: { ...staging },
    held: false,
    effector: { ...HOME },
    gripper: "open",
    estop: false,
    ready: true,
  };
}

function audit(session: Session, state: ActionState, message: string): AuditEvent {
  return { seq: session.audit.length + 1, state, message };
}

function withAudit(session: Session, state: ActionState, message: string): Session {
  return {
    ...session,
    state,
    audit: [...session.audit, audit(session, state, message)],
  };
}

export function createSession(): Session {
  return {
    traceId: nextId("trc"),
    actionId: null,
    state: "idle",
    actorId: "agent.warehouse",
    modelId: "helix",
    deviceId: "atlas-arm-1",
    intent: "",
    proposal: null,
    decision: null,
    approval: "not_required",
    frames: [],
    cursor: -1,
    executionComplete: false,
    replayed: false,
    sensors: null,
    verification: null,
    controllerClaim: null,
    audit: [],
    worlds: {
      "atlas-arm-1": freshWorld("atlas-arm-1"),
      "meridian-gantry-1": freshWorld("meridian-gantry-1"),
    },
    baselineZone: "staging",
    fault: "none",
    error: null,
  };
}

export interface ConfigureInput {
  modelId?: ModelId;
  deviceId?: DeviceId;
  actorId?: ActorId;
  intent?: string;
  fault?: FaultMode;
}

export function configure(session: Session, input: ConfigureInput): Session {
  return {
    ...session,
    modelId: input.modelId ?? session.modelId,
    deviceId: input.deviceId ?? session.deviceId,
    actorId: input.actorId ?? session.actorId,
    intent: input.intent ?? session.intent,
    fault: input.fault ?? session.fault,
    baselineZone: session.worlds[input.deviceId ?? session.deviceId].objectZone,
  };
}

export function resetDevice(session: Session, deviceId: DeviceId): Session {
  return {
    ...session,
    worlds: {
      ...session.worlds,
      [deviceId]: freshWorld(deviceId),
    },
  };
}

export function beginAction(session: Session, input: ConfigureInput): Session {
  const configured = configure(session, input);
  return {
    ...configured,
    traceId: nextId("trc"),
    actionId: null,
    state: "idle",
    proposal: null,
    decision: null,
    approval: "not_required",
    frames: [],
    cursor: -1,
    executionComplete: false,
    replayed: false,
    sensors: null,
    verification: null,
    controllerClaim: null,
    audit: [],
    error: null,
    baselineZone: configured.worlds[configured.deviceId].objectZone,
  };
}

function postcondition(parsed: ReturnType<typeof parseIntent>): Record<string, string> {
  if ("error" in parsed) return {};
  if (parsed.action === "device.status") {
    return { "device.ready": "true", "device.estop": "false" };
  }
  return {
    "object.id": parsed.objectId ?? OBJECT_ID,
    "object.zone": parsed.destination ?? "inspection",
    "object.held": "false",
  };
}

function idempotencyKey(
  actorId: ActorId,
  deviceId: DeviceId,
  actionName: string,
  parameters: TapProposal["action"]["parameters"],
): string {
  return [
    actorId,
    deviceId,
    actionName,
    parameters.objectId ?? "",
    parameters.destination ?? "",
  ].join("|");
}

export function propose(session: Session, parsed: ParsedIntent | ParseFailure = parseIntent(session.intent)): Session {
  if ("error" in parsed) {
    return withAudit(
      {
        ...session,
        proposal: null,
        decision: null,
        frames: [],
        cursor: -1,
        executionComplete: false,
        replayed: false,
        sensors: null,
        verification: null,
        controllerClaim: null,
        error: parsed.error,
        approval: "not_required",
      },
      "failed",
      `The model did not produce a TAP action. ${parsed.error}`,
    );
  }

  const actionId = nextId("act");
  const parameters =
    parsed.action === "object.relocate"
      ? { objectId: parsed.objectId, destination: parsed.destination }
      : {};
  const proposal: TapProposal = {
    tap: TAP_VERSION,
    actionId,
    traceId: session.traceId,
    idempotencyKey: idempotencyKey(
      session.actorId,
      session.deviceId,
      parsed.action,
      parameters,
    ),
    modelId: session.modelId,
    actorId: session.actorId,
    deviceId: session.deviceId,
    intent: session.intent,
    planningTrace: planningTrace(session.modelId, parsed),
    action: {
      name: parsed.action,
      target: session.deviceId,
      parameters,
      constraints: { maxSpeed: speedLimit(session.modelId) },
      postcondition: postcondition(parsed),
    },
  };

  return withAudit(
    {
      ...session,
      actionId,
      proposal,
      decision: null,
      approval: "not_required",
      frames: [],
      cursor: -1,
      executionComplete: false,
      replayed: false,
      sensors: null,
      verification: null,
      controllerClaim: null,
      error: null,
      baselineZone: session.worlds[session.deviceId].objectZone,
    },
    "proposed",
    `${ACTORS[session.actorId].name} via ${session.modelId} proposed ${parsed.action} for ${DEVICES[session.deviceId].name}.`,
  );
}

export function authorize(session: Session): Session {
  if (!session.proposal || session.state !== "proposed") return session;
  const decision = evaluatePolicy(session, session.proposal);
  if (decision.effect === "deny") {
    return withAudit(
      {
        ...session,
        decision,
        approval: "not_required",
        frames: [],
        error: decision.summary,
      },
      "failed",
      decision.summary,
    );
  }
  if (decision.effect === "require_approval") {
    return withAudit(
      {
        ...session,
        decision,
        approval: "pending",
      },
      "proposed",
      decision.summary,
    );
  }
  return withAudit(
    {
      ...session,
      decision,
      approval: "not_required",
    },
    "authorized",
    decision.summary,
  );
}

export function decideApproval(session: Session, approved: boolean): Session {
  if (session.approval !== "pending" || !session.proposal) return session;
  if (!approved) {
    return withAudit(
      {
        ...session,
        approval: "rejected",
        frames: [],
        error: "The operator rejected the action. No device command was issued.",
      },
      "failed",
      "Operator rejected the restricted-bay action before dispatch.",
    );
  }
  return withAudit(
    {
      ...session,
      approval: "approved",
    },
    "authorized",
    "Operator approved the restricted-bay action.",
  );
}

function alreadySatisfied(session: Session): boolean {
  const proposal = session.proposal;
  if (!proposal || proposal.action.name !== "object.relocate") return false;
  const world = session.worlds[session.deviceId];
  return (
    world.objectZone === proposal.action.parameters.destination &&
    world.held === false &&
    world.objectId === proposal.action.parameters.objectId
  );
}

export function dispatch(session: Session): Session {
  if (session.state !== "authorized" || !session.proposal) return session;

  if (alreadySatisfied(session)) {
    const reading = observe(session);
    const verification = compare(session, reading);
    return withAudit(
      {
        ...session,
        frames: [],
        cursor: -1,
        executionComplete: true,
        replayed: true,
        sensors: reading,
        verification,
        controllerClaim:
          "No new command was sent. The postcondition was already true, so the idempotent request was not executed again.",
      },
      "succeeded",
      "Replay protection: the tote is already in the requested zone, so TAP did not move it again.",
    );
  }

  const world = session.worlds[session.deviceId];
  let frames = translate(world, session.proposal);
  if (session.fault === "estop" && frames.length > 2) {
    frames = frames.slice(0, 2);
  }

  return withAudit(
    {
      ...session,
      frames,
      cursor: -1,
      executionComplete: frames.length === 0,
    },
    "queued",
    `Gateway queued ${frames.length} ${DEVICES[session.deviceId].dialect} command${frames.length === 1 ? "" : "s"}.`,
  );
}

export function step(session: Session): Session {
  if (session.state !== "queued" && session.state !== "executing") return session;
  if (session.executionComplete) return session;

  const next = session.cursor + 1;
  const frame = session.frames[next];
  if (!frame) {
    return { ...session, executionComplete: true };
  }

  const worlds = {
    ...session.worlds,
    [session.deviceId]: frame.world,
  };

  let nextSession: Session = {
    ...session,
    worlds,
    cursor: next,
    controllerClaim: frame.claimed,
    executionComplete: next === session.frames.length - 1,
  };

  if (session.fault === "estop" && nextSession.executionComplete) {
    const stopped = {
      ...frame.world,
      estop: true,
      ready: false,
      effector: { ...frame.world.effector },
      object: { ...frame.world.object },
    };
    nextSession = {
      ...nextSession,
      worlds: { ...worlds, [session.deviceId]: stopped },
      controllerClaim: `${DEVICES[session.deviceId].name} emergency stop opened. Motion halted.`,
    };
    return withAudit(
      nextSession,
      "aborted",
      "The device controller aborted execution on emergency stop. TAP will not treat this as success.",
    );
  }

  const label =
    next === 0 && session.state === "queued"
      ? `Execution started. ${frame.label}.`
      : frame.label;
  return withAudit(nextSession, "executing", label);
}

export function observe(session: Session): SensorReading {
  const world = session.worlds[session.deviceId];
  const device = DEVICES[session.deviceId];
  if (session.fault === "telemetry_lost") {
    return {
      source: `${device.cell}.sensors`,
      available: false,
      objectId: world.objectId,
      objectZone: null,
      held: null,
      deviceReady: false,
      estop: world.estop,
      note: "Telemetry did not arrive. TAP will not infer success or failure from the missing reading.",
    };
  }

  if (session.fault === "sensor_mismatch" && session.proposal?.action.name === "object.relocate") {
    return {
      source: `${device.cell}.sensors`,
      available: true,
      objectId: world.objectId,
      objectZone: session.baselineZone,
      held: false,
      deviceReady: world.ready,
      estop: world.estop,
      note: "Cell sensors still place the tote in the starting zone. This reading disagrees with the controller acknowledgement.",
    };
  }

  return {
    source: `${device.cell}.sensors`,
    available: true,
    objectId: world.objectId,
    objectZone: world.objectZone,
    held: world.held,
    deviceReady: world.ready && !world.estop,
    estop: world.estop,
    note: "Sensor reading taken after execution, independent of the controller acknowledgement.",
  };
}

function compare(session: Session, reading: SensorReading): VerificationResult {
  const expected = session.proposal?.action.postcondition ?? {};
  if (!reading.available) {
    return {
      outcome: "unknown",
      expected,
      observed: { telemetry: "missing" },
      evidence: [reading.note],
    };
  }

  if (session.proposal?.action.name === "device.status") {
    const observed = {
      "device.ready": String(reading.deviceReady),
      "device.estop": String(reading.estop),
    };
    const ok = reading.deviceReady && !reading.estop;
    return {
      outcome: ok ? "verified" : "failed",
      expected,
      observed,
      evidence: [reading.note],
    };
  }

  const observed = {
    "object.id": reading.objectId,
    "object.zone": reading.objectZone ?? "unknown",
    "object.held": String(reading.held),
  };
  const ok =
    observed["object.id"] === expected["object.id"] &&
    observed["object.zone"] === expected["object.zone"] &&
    observed["object.held"] === expected["object.held"];

  return {
    outcome: ok ? "verified" : "failed",
    expected,
    observed,
    evidence: [
      reading.note,
      session.controllerClaim ?? "No controller acknowledgement was recorded.",
    ],
  };
}

export function verify(session: Session): Session {
  if (!session.proposal) return session;
  if (session.state === "failed" && session.frames.length === 0 && !session.replayed) {
    return session;
  }
  if (
    session.state !== "executing" &&
    session.state !== "aborted" &&
    session.state !== "queued" &&
    session.state !== "succeeded"
  ) {
    return session;
  }

  const reading = observe(session);
  const verification = compare(session, reading);

  if (session.state === "aborted") {
    return withAudit(
      { ...session, sensors: reading, verification },
      "aborted",
      "Verification read the cell after the abort. The postcondition is not met.",
    );
  }

  if (verification.outcome === "unknown") {
    return withAudit(
      { ...session, sensors: reading, verification, executionComplete: true },
      "unknown",
      "Outcome is unknown because telemetry was not available. TAP did not convert the gap into success.",
    );
  }

  if (verification.outcome === "verified") {
    return withAudit(
      { ...session, sensors: reading, verification, executionComplete: true },
      "succeeded",
      "Sensors match the postcondition. The action is verified.",
    );
  }

  return withAudit(
    { ...session, sensors: reading, verification, executionComplete: true },
    "failed",
    "Sensors do not match the postcondition. The controller acknowledgement was not accepted as proof.",
  );
}

export async function proposeForSession(session: Session): Promise<Session> {
  if (session.modelId !== "hosted") return propose(session);
  const parsed = await proposeWithHostedModel(session.intent);
  return propose(session, parsed);
}

export async function runToCompletion(input: RunInput): Promise<Session> {
  let session = configure(createSession(), {
    modelId: input.modelId,
    deviceId: input.deviceId,
    actorId: input.actorId,
    intent: input.intent,
    fault: input.fault ?? "none",
  });
  session = await proposeForSession(session);
  if (session.state === "failed") return session;
  session = authorize(session);
  if (session.decision?.effect === "deny") return session;
  if (session.decision?.effect === "require_approval") {
    if (input.approval === "approve") session = decideApproval(session, true);
    else if (input.approval === "reject") return decideApproval(session, false);
    else return session;
  }
  session = dispatch(session);
  if (session.replayed) return session;
  while (!session.executionComplete && session.state !== "aborted" && session.state !== "failed") {
    const before = session.cursor;
    session = step(session);
    if (session.cursor === before && !session.executionComplete) break;
  }
  return verify(session);
}

export function validateRunInput(body: unknown): RunInput | { error: string } {
  if (!body || typeof body !== "object") return { error: "Request body must be an object." };
  const record = body as Record<string, unknown>;
  const modelId = record.modelId;
  const deviceId = record.deviceId;
  const actorId = record.actorId;
  const intent = record.intent;
  const fault = record.fault;
  const approval = record.approval;

  if (typeof modelId !== "string" || !isModelId(modelId)) {
    return { error: "modelId must be helix, northstar, or hosted." };
  }
  if (typeof deviceId !== "string" || !isDeviceId(deviceId)) {
    return { error: "deviceId must be atlas-arm-1 or meridian-gantry-1." };
  }
  if (typeof actorId !== "string" || !isActorId(actorId)) {
    return { error: "actorId must be agent.warehouse or agent.visitor." };
  }
  if (typeof intent !== "string" || intent.length > 500) {
    return { error: "intent must be a string of 500 characters or fewer." };
  }
  if (
    fault !== undefined &&
    fault !== "none" &&
    fault !== "sensor_mismatch" &&
    fault !== "telemetry_lost" &&
    fault !== "estop"
  ) {
    return { error: "fault is not a known demonstration mode." };
  }
  if (approval !== undefined && approval !== "approve" && approval !== "reject") {
    return { error: "approval must be approve or reject." };
  }

  return {
    modelId,
    deviceId,
    actorId,
    intent,
    fault,
    approval,
  };
}

export function publicResult(session: Session) {
  const device = DEVICES[session.deviceId];
  const world = session.worlds[session.deviceId];
  return {
    tap: TAP_VERSION,
    traceId: session.traceId,
    actionId: session.actionId,
    state: session.state,
    model: session.modelId,
    actor: session.actorId,
    device: {
      id: device.id,
      name: device.name,
      dialect: device.dialect,
    },
    proposal: session.proposal,
    decision: session.decision,
    approval: session.approval,
    replayed: session.replayed,
    vendorCommands: session.frames.map((frame) => ({
      label: frame.label,
      dialect: frame.command.dialect,
      step: frame.command.step,
      payload: frame.command.payload,
    })),
    controllerClaim: session.controllerClaim,
    sensors: session.sensors,
    verification: session.verification,
    world: {
      objectId: world.objectId,
      zone: world.objectZone,
      held: world.held,
      estop: world.estop,
    },
    audit: session.audit,
    error: session.error,
  };
}
