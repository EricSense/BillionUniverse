export type PersonId = "you" | "mira" | "ken" | "ruth";

export type ServiceId =
  | "notice-board"
  | "public-library"
  | "order-ledger"
  | "compute-mill"
  | "restricted-archive"
  | "public-knowledge"
  | "public-code";

export type Operation =
  | "read-notice"
  | "change-notice"
  | "retrieve-report"
  | "file-report"
  | "lookup-order"
  | "release-order"
  | "sum-ledger"
  | "record-total"
  | "open-archive"
  | "read-knowledge"
  | "lookup-repository";

export type OutcomeStatus =
  | "completed"
  | "retrieved"
  | "confirmed"
  | "pending"
  | "denied"
  | "failed"
  | "unknown";

export interface Person {
  id: PersonId;
  name: string;
  role: string;
  canReadPublic: boolean;
  canUseServices: boolean;
  canApprove: boolean;
}

export interface DigitalService {
  id: ServiceId;
  name: string;
  kind: "information" | "document" | "database" | "compute" | "archive";
  summary: string;
  aliases: string[];
}

export interface LedgerLine {
  item: string;
  amount: number;
}

export interface DigitalWorld {
  notice: string;
  report: {
    id: string;
    title: string;
    body: string;
    filed: boolean;
  };
  order: {
    id: string;
    status: string;
    destination: string;
  };
  ledger: LedgerLine[];
  recordedTotal: number | null;
  archive: {
    title: string;
    body: string;
    open: boolean;
  };
}

export interface Plan {
  operation: Operation | null;
  serviceId: ServiceId | null;
  summary: string;
  target: string | null;
}

export interface StepRecord {
  name: "discover" | "connect" | "execute" | "return" | "verify";
  ok: boolean;
  detail: string;
}

export interface ReachOutcome {
  id: string;
  personId: PersonId;
  personName: string;
  intention: string;
  plan: Plan;
  steps: StepRecord[];
  status: OutcomeStatus;
  accountable: string;
  returned: string;
  permissionUsed: string;
  found: string;
  before: string;
  after: string;
  changed: boolean;
}

export interface UniverseView {
  world: DigitalWorld;
  people: Person[];
  services: DigitalService[];
  outcomes: ReachOutcome[];
  pending: ReachOutcome | null;
}
