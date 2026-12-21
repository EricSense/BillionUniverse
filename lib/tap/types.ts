export const TAP_VERSION = "0.1.0";

export type ActionState =
  | "idle"
  | "proposed"
  | "authorized"
  | "queued"
  | "executing"
  | "succeeded"
  | "failed"
  | "aborted"
  | "unknown";

export type ZoneId = "staging" | "inspection" | "restricted";

export type ModelId = "helix" | "northstar" | "hosted";

export type DeviceId = "atlas-arm-1" | "meridian-gantry-1";

export type ActorId = "agent.warehouse" | "agent.visitor";

export type ActionName = "object.relocate" | "device.status";

export type FaultMode = "none" | "sensor_mismatch" | "telemetry_lost" | "estop";

export type ApprovalState = "not_required" | "pending" | "approved" | "rejected";

export interface Pose {
  x: number;
  y: number;
}

export interface Capability {
  name: ActionName;
  summary: string;
}

export interface Actor {
  id: ActorId;
  name: string;
  organization: string;
  scopes: ActionName[];
  devices: DeviceId[];
}

export interface DeviceDescriptor {
  id: DeviceId;
  name: string;
  manufacturer: string;
  dialect: string;
  cell: string;
  kind: "arm" | "gantry";
  capabilities: Capability[];
}

export interface TapAction {
  name: ActionName;
  target: DeviceId;
  parameters: {
    objectId?: string;
    destination?: ZoneId;
  };
  constraints: {
    maxSpeed: number;
  };
  postcondition: Record<string, string>;
}

export interface TapProposal {
  tap: typeof TAP_VERSION;
  actionId: string;
  traceId: string;
  idempotencyKey: string;
  modelId: ModelId;
  actorId: ActorId;
  deviceId: DeviceId;
  intent: string;
  planningTrace: string[];
  action: TapAction;
}

export interface PolicyCheck {
  name: string;
  passed: boolean;
  detail: string;
}

export interface PolicyDecision {
  effect: "allow" | "deny" | "require_approval";
  code: string;
  summary: string;
  checks: PolicyCheck[];
}

export interface VendorCommand {
  dialect: string;
  step: string;
  payload: Record<string, string | number | boolean>;
}

export interface CellWorld {
  deviceId: DeviceId;
  objectId: string;
  objectZone: ZoneId;
  object: Pose;
  held: boolean;
  effector: Pose;
  gripper: "open" | "closed" | "vacuum";
  estop: boolean;
  ready: boolean;
}

export interface ExecutionFrame {
  index: number;
  label: string;
  command: VendorCommand;
  world: CellWorld;
  claimed: string;
}

export interface SensorReading {
  source: string;
  available: boolean;
  objectId: string;
  objectZone: ZoneId | null;
  held: boolean | null;
  deviceReady: boolean;
  estop: boolean;
  note: string;
}

export interface VerificationResult {
  outcome: "verified" | "failed" | "unknown";
  expected: Record<string, string>;
  observed: Record<string, string>;
  evidence: string[];
}

export interface AuditEvent {
  seq: number;
  state: ActionState;
  message: string;
}

export interface Session {
  traceId: string;
  actionId: string | null;
  state: ActionState;
  actorId: ActorId;
  modelId: ModelId;
  deviceId: DeviceId;
  intent: string;
  proposal: TapProposal | null;
  decision: PolicyDecision | null;
  approval: ApprovalState;
  frames: ExecutionFrame[];
  cursor: number;
  executionComplete: boolean;
  replayed: boolean;
  sensors: SensorReading | null;
  verification: VerificationResult | null;
  controllerClaim: string | null;
  audit: AuditEvent[];
  worlds: Record<DeviceId, CellWorld>;
  baselineZone: ZoneId;
  fault: FaultMode;
  error: string | null;
}

export interface RunInput {
  modelId: ModelId;
  deviceId: DeviceId;
  actorId: ActorId;
  intent: string;
  fault?: FaultMode;
  approval?: "approve" | "reject";
}
