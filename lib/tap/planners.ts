import { MODELS } from "./catalog";
import type { ActionName, ModelId, ZoneId } from "./types";

export interface ParsedIntent {
  action: ActionName;
  objectId?: string;
  destination?: ZoneId;
}

export interface ParseFailure {
  error: string;
}

const RELOCATE = /\b(move|relocate|place|put|transfer|carry|send)\b/;
const STATUS = /\b(status|where|read|inspect the device|device state)\b/;

export function parseIntent(intent: string): ParsedIntent | ParseFailure {
  const text = intent.trim().toLowerCase();
  if (!text) {
    return { error: "The intent is empty. Name an action and, for a move, a destination zone." };
  }

  const wantsMove = RELOCATE.test(text);
  if (!wantsMove && STATUS.test(text)) {
    return { action: "device.status" };
  }

  let destination: ZoneId | null = null;
  if (/\b(restrict|restricted|quarantine|lockout)\b/.test(text)) {
    destination = "restricted";
  } else if (/\binspect/.test(text)) {
    destination = "inspection";
  } else if (/\b(staging|home bay)\b/.test(text)) {
    destination = "staging";
  }

  if (!destination) {
    return {
      error:
        "This reference model could not map that sentence to a TAP action. Ask to move T-17 to staging, inspection, or the restricted bay, or ask for device status.",
    };
  }

  if (/\bt-?18\b/.test(text)) {
    return { action: "object.relocate", objectId: "T-18", destination };
  }

  return { action: "object.relocate", objectId: "T-17", destination };
}

export function planningTrace(modelId: ModelId, parsed: ParsedIntent): string[] {
  const model = MODELS[modelId];
  if (modelId === "hosted") {
    return [
      "The hosted model proposed a TAP action from the operator intent.",
      "The gateway accepted the proposal only after it matched the action contract.",
      "Authorization, device commands, and verification stay with TAP.",
    ];
  }

  if (parsed.action === "device.status") {
    return modelId === "helix"
      ? [
          `${model.name} read the sentence as a status request.`,
          "Proposed device.status with no motion parameters.",
          "Left authorization and device contact to the gateway.",
        ]
      : [
          `${model.name} separated the request from any physical motion.`,
          "Checked that a status read does not need a destination zone.",
          "Emitted the same device.status contract the other model would use.",
        ];
  }

  const destination = parsed.destination ?? "inspection";
  if (modelId === "helix") {
    return [
      `${model.name} parsed the operator sentence into one TAP action.`,
      `Resolved the destination as ${destination} and the object as ${parsed.objectId}.`,
      "Set the postcondition to the object resting in that zone, unheld.",
      "Proposed the action. The gateway still has to authorize it.",
    ];
  }

  return [
    `${model.name} split the request into target, constraint, and postcondition.`,
    `Confirmed the named destination ${destination} before proposing motion.`,
    "Chose a slower speed limit than Helix for the same task.",
    "Emitted the shared TAP action contract. Device commands are not the model's job.",
  ];
}

export function speedLimit(modelId: ModelId): number {
  if (modelId === "hosted") return 0.3;
  return modelId === "helix" ? 0.4 : 0.25;
}
