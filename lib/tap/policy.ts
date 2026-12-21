import {
  ACTORS,
  CELL_SPEED_LIMIT,
  DEVICES,
  OBJECT_ID,
  isZoneId,
} from "./catalog";
import type { PolicyCheck, PolicyDecision, Session, TapProposal } from "./types";

function check(
  name: string,
  passed: boolean,
  detail: string,
): PolicyCheck {
  return { name, passed, detail };
}

export function evaluatePolicy(
  session: Session,
  proposal: TapProposal,
): PolicyDecision {
  const actor = ACTORS[session.actorId];
  const device = DEVICES[proposal.deviceId];
  const action = proposal.action;
  const checks: PolicyCheck[] = [];

  checks.push(
    check(
      "Actor identity",
      Boolean(actor),
      actor
        ? `${actor.name} is registered to ${actor.organization}.`
        : "The requesting actor is not registered.",
    ),
  );

  checks.push(
    check(
      "Device identity",
      Boolean(device) && proposal.deviceId === session.deviceId,
      device
        ? `${device.name} is registered as ${device.manufacturer} on ${device.cell}.`
        : "The target device is not registered.",
    ),
  );

  const capability = device?.capabilities.some((item) => item.name === action.name);
  checks.push(
    check(
      "Declared capability",
      Boolean(capability),
      capability
        ? `${device.name} declares ${action.name}.`
        : "The device has not declared this action.",
    ),
  );

  const deviceAllowed = Boolean(actor?.devices.includes(proposal.deviceId));
  checks.push(
    check(
      "Device scope",
      deviceAllowed,
      deviceAllowed
        ? `${actor.name} may address ${device.name}.`
        : `${actor?.name ?? "This actor"} is not permitted to address this device.`,
    ),
  );

  const scopeAllowed = Boolean(actor?.scopes.includes(action.name));
  checks.push(
    check(
      "Action scope",
      scopeAllowed,
      scopeAllowed
        ? `${actor.name} holds the ${action.name} scope.`
        : `${actor?.name ?? "This actor"} does not hold the ${action.name} scope.`,
    ),
  );

  let parametersOk = true;
  let parameterDetail = "Parameters match the declared action.";
  if (action.name === "object.relocate") {
    const objectId = action.parameters.objectId;
    const destination = action.parameters.destination;
    parametersOk =
      objectId === OBJECT_ID &&
      typeof destination === "string" &&
      isZoneId(destination);
    parameterDetail = parametersOk
      ? `Object ${objectId} may be moved to ${destination}.`
      : "The object or destination is outside the cell inventory.";
  } else {
    parameterDetail = "Status reads carry no motion parameters.";
  }
  checks.push(check("Parameters", parametersOk, parameterDetail));

  const speedOk =
    action.constraints.maxSpeed > 0 &&
    action.constraints.maxSpeed <= CELL_SPEED_LIMIT;
  checks.push(
    check(
      "Speed constraint",
      speedOk,
      speedOk
        ? `Requested speed ${action.constraints.maxSpeed.toFixed(2)} is within the cell limit of ${CELL_SPEED_LIMIT.toFixed(2)}.`
        : `Requested speed ${action.constraints.maxSpeed} exceeds the cell limit.`,
    ),
  );

  const denied = checks.some((item) => !item.passed);
  if (denied) {
    return {
      effect: "deny",
      code: "NOT_AUTHORIZED",
      summary: "Policy denied the action. No device command was issued.",
      checks,
    };
  }

  const restricted =
    action.name === "object.relocate" &&
    action.parameters.destination === "restricted";
  if (restricted) {
    return {
      effect: "require_approval",
      code: "APPROVAL_REQUIRED",
      summary:
        "The destination is a restricted bay. An operator must approve before any command is sent.",
      checks: [
        ...checks,
        check(
          "Risk tier",
          true,
          "Restricted-bay motion is high impact and waits for operator approval.",
        ),
      ],
    };
  }

  return {
    effect: "allow",
    code: "AUTHORIZED",
    summary: "Identity, scope, capability, and constraints all passed.",
    checks: [
      ...checks,
      check("Risk tier", true, "This action is within the automatic approval tier."),
    ],
  };
}
