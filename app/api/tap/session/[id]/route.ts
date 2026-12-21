import {
  authorize,
  beginAction,
  createSession,
  decideApproval,
  dispatch,
  proposeForSession,
  resetDevice,
  step,
  verify,
} from "@/lib/tap/gateway";
import { hostedModelConfigured } from "@/lib/tap/hosted";
import {
  isSessionId,
  readStoredSession,
  writeStoredSession,
} from "@/lib/tap/store";
import {
  isActorId,
  isDeviceId,
  isModelId,
} from "@/lib/tap/catalog";
import type { FaultMode, Session } from "@/lib/tap/types";

const FAULTS: FaultMode[] = ["none", "sensor_mismatch", "telemetry_lost", "estop"];

function isFault(value: unknown): value is FaultMode {
  return typeof value === "string" && FAULTS.includes(value as FaultMode);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!isSessionId(id)) {
    return Response.json({ error: "Unknown gateway session." }, { status: 404 });
  }
  const current = readStoredSession(id);
  if (!current) {
    return Response.json({ error: "Unknown gateway session." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return Response.json({ error: "Request body must be an object." }, { status: 400 });
  }
  const record = body as Record<string, unknown>;
  const op = record.op;
  let next: Session = current;

  if (op === "reset") {
    next = createSession();
  } else if (op === "begin") {
    const modelId = record.modelId;
    const deviceId = record.deviceId;
    const actorId = record.actorId;
    const intent = record.intent;
    const fault = record.fault ?? "none";
    if (typeof modelId !== "string" || !isModelId(modelId)) {
      return Response.json({ error: "modelId is not recognized." }, { status: 400 });
    }
    if (modelId === "hosted" && !hostedModelConfigured()) {
      return Response.json(
        { error: "No hosted model is connected to this gateway." },
        { status: 409 },
      );
    }
    if (typeof deviceId !== "string" || !isDeviceId(deviceId)) {
      return Response.json({ error: "deviceId is not recognized." }, { status: 400 });
    }
    if (typeof actorId !== "string" || !isActorId(actorId)) {
      return Response.json({ error: "actorId is not recognized." }, { status: 400 });
    }
    if (typeof intent !== "string" || intent.length > 500) {
      return Response.json({ error: "intent must be 500 characters or fewer." }, { status: 400 });
    }
    if (!isFault(fault)) {
      return Response.json({ error: "fault is not a known demonstration mode." }, { status: 400 });
    }
    const base = record.restore === true ? resetDevice(current, deviceId) : current;
    next = beginAction(base, { modelId, deviceId, actorId, intent, fault });
  } else if (op === "propose") {
    next = await proposeForSession(current);
  } else if (op === "authorize") {
    next = authorize(current);
  } else if (op === "approve") {
    next = decideApproval(current, true);
  } else if (op === "reject") {
    next = decideApproval(current, false);
  } else if (op === "dispatch") {
    next = dispatch(current);
  } else if (op === "step") {
    next = step(current);
  } else if (op === "verify") {
    next = verify(current);
  } else {
    return Response.json({ error: "Unknown gateway operation." }, { status: 400 });
  }

  writeStoredSession(id, next);
  return Response.json({ id, session: next });
}
