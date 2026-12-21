import type {
  Actor,
  ActorId,
  DeviceDescriptor,
  DeviceId,
  ModelId,
  Pose,
  ZoneId,
} from "./types";

export const ZONES: Record<
  ZoneId,
  { x: number; y: number; w: number; h: number; label: string }
> = {
  staging: { x: 28, y: 188, w: 156, h: 132, label: "Staging" },
  inspection: { x: 456, y: 188, w: 156, h: 132, label: "Inspection" },
  restricted: { x: 232, y: 28, w: 176, h: 108, label: "Restricted" },
};

export const HOME: Pose = { x: 320, y: 214 };

export const MODELS: Record<
  ModelId,
  { id: ModelId; name: string; role: string; summary: string }
> = {
  helix: {
    id: "helix",
    name: "Helix",
    role: "Reference model",
    summary:
      "Maps an operator sentence onto one TAP action and a conservative speed limit.",
  },
  northstar: {
    id: "northstar",
    name: "Northstar",
    role: "Reference model",
    summary:
      "Uses a different planning trace and a slower speed limit, then emits the same TAP action contract.",
  },
  hosted: {
    id: "hosted",
    name: "Hosted model",
    role: "Connected model",
    summary:
      "Asks a configured model to propose the TAP action. The gateway still authorizes, executes, and verifies.",
  },
};

export const ACTORS: Record<ActorId, Actor> = {
  "agent.warehouse": {
    id: "agent.warehouse",
    name: "Warehouse agent",
    organization: "Northline Logistics",
    scopes: ["object.relocate", "device.status"],
    devices: ["atlas-arm-1", "meridian-gantry-1"],
  },
  "agent.visitor": {
    id: "agent.visitor",
    name: "Visitor agent",
    organization: "Unaffiliated",
    scopes: [],
    devices: [],
  },
};

export const DEVICES: Record<DeviceId, DeviceDescriptor> = {
  "atlas-arm-1": {
    id: "atlas-arm-1",
    name: "Atlas Arm",
    manufacturer: "Atlas Robotics",
    dialect: "atlas.arm.v2",
    cell: "Cell A",
    kind: "arm",
    capabilities: [
      {
        name: "object.relocate",
        summary: "Move a known tote between declared zones.",
      },
      {
        name: "device.status",
        summary: "Read controller readiness and emergency-stop state.",
      },
    ],
  },
  "meridian-gantry-1": {
    id: "meridian-gantry-1",
    name: "Meridian Gantry",
    manufacturer: "Meridian Motion",
    dialect: "meridian.rpc.v1",
    cell: "Cell B",
    kind: "gantry",
    capabilities: [
      {
        name: "object.relocate",
        summary: "Transfer a known tote between declared zones.",
      },
      {
        name: "device.status",
        summary: "Read gantry readiness and emergency-stop state.",
      },
    ],
  },
};

export const CELL_SPEED_LIMIT = 0.5;

export const OBJECT_ID = "T-17";

export function zoneCenter(zone: ZoneId): Pose {
  const box = ZONES[zone];
  return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
}

export function isZoneId(value: string): value is ZoneId {
  return value === "staging" || value === "inspection" || value === "restricted";
}

export function isModelId(value: string): value is ModelId {
  return value === "helix" || value === "northstar" || value === "hosted";
}

export function isDeviceId(value: string): value is DeviceId {
  return value === "atlas-arm-1" || value === "meridian-gantry-1";
}

export function isActorId(value: string): value is ActorId {
  return value === "agent.warehouse" || value === "agent.visitor";
}
