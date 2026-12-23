export type PersonId = "mira" | "ken" | "ruth";

export type ServiceId =
  | "notice-board"
  | "public-library"
  | "order-ledger"
  | "compute-mill"
  | "restricted-archive";

export type Operation =
  | "read-notice"
  | "retrieve-report"
  | "lookup-order"
  | "sum-ledger"
  | "open-archive";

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
  };
  order: {
    id: string;
    status: string;
    destination: string;
  };
  ledger: LedgerLine[];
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
  changed: boolean;
}

export interface UniverseView {
  world: DigitalWorld;
  people: Person[];
  services: DigitalService[];
  outcomes: ReachOutcome[];
  pending: ReachOutcome | null;
}
