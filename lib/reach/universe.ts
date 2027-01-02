import type { DigitalService, DigitalWorld, Operation, Person, PersonId } from "./types";

export const PEOPLE: Person[] = [
  {
    id: "you",
    name: "You",
    role: "Customer",
    canReadPublic: true,
    canUseServices: false,
    canApprove: false,
  },
  {
    id: "mira",
    name: "Mira Sol",
    role: "Operator",
    canReadPublic: true,
    canUseServices: true,
    canApprove: false,
  },
  {
    id: "ken",
    name: "Ken Adeyemi",
    role: "Visitor",
    canReadPublic: true,
    canUseServices: false,
    canApprove: false,
  },
  {
    id: "ruth",
    name: "Ruth Calder",
    role: "Archive keeper",
    canReadPublic: true,
    canUseServices: false,
    canApprove: true,
  },
];

export const SERVICES: DigitalService[] = [
  {
    id: "notice-board",
    name: "Notice board",
    kind: "information",
    summary: "Public information that can be read, and changed only with permission.",
    aliases: ["notice", "notice board", "harbor"],
  },
  {
    id: "public-library",
    name: "Public library",
    kind: "document",
    summary: "A document store beyond the person's own screen.",
    aliases: ["inspection report", "report", "library", "document"],
  },
  {
    id: "order-ledger",
    name: "Order ledger",
    kind: "database",
    summary: "A database of orders that can be looked up or released.",
    aliases: ["order 1842", "order", "ledger lookup", "1842"],
  },
  {
    id: "compute-mill",
    name: "Compute mill",
    kind: "compute",
    summary: "A remote computer that can total the March ledger and record the result.",
    aliases: ["march ledger", "compute", "total", "sum", "record"],
  },
  {
    id: "restricted-archive",
    name: "Restricted archive",
    kind: "archive",
    summary: "A closed digital archive. Opening it waits for the keeper.",
    aliases: ["restricted archive", "archive", "restricted"],
  },
  {
    id: "public-knowledge",
    name: "Public knowledge",
    kind: "information",
    summary: "A real public encyclopedia. Reach retrieves a verified summary.",
    aliases: ["wikipedia", "encyclopedia", "public knowledge"],
  },
  {
    id: "public-code",
    name: "Public code",
    kind: "document",
    summary: "A real public code host. Reach looks up a public repository.",
    aliases: ["github", "repository", "billion universe repository"],
  },
];

export const OPEN_NOTICE = "The harbor is open.";
export const CLOSED_NOTICE = "The harbor is closed until inspection.";

export function startingWorld(): DigitalWorld {
  return {
    notice: CLOSED_NOTICE,
    report: {
      id: "DOC-19",
      title: "Inspection report",
      body: "Seal checked. Crate released to outbound.",
      filed: false,
    },
    order: {
      id: "1842",
      status: "packed",
      destination: "North pier",
    },
    ledger: [
      { item: "berth fee", amount: 40 },
      { item: "crane time", amount: 75 },
      { item: "seal check", amount: 15 },
    ],
    recordedTotal: null,
    archive: {
      title: "Restricted archive",
      body: "Keeper copy: outbound release 19-A.",
      open: false,
    },
  };
}

export function personById(id: string): Person | undefined {
  return PEOPLE.find((person) => person.id === id);
}

export function isPersonId(value: string): value is PersonId {
  return value === "you" || value === "mira" || value === "ken" || value === "ruth";
}

export function serviceById(id: string): DigitalService | undefined {
  return SERVICES.find((service) => service.id === id);
}

export function ledgerTotal(world: DigitalWorld): number {
  return world.ledger.reduce((sum, line) => sum + line.amount, 0);
}

export function noticeFromIntention(intention: string): string | null {
  const match = intention.match(/change the notice to say\s+(.+)/i);
  if (!match) return null;
  const raw = match[1].trim().replace(/[.]+$/, "");
  if (!raw) return null;
  const text = raw.charAt(0).toUpperCase() + raw.slice(1);
  return `${text}.`;
}

export function snapshot(world: DigitalWorld, operation: Operation | null): string {
  if (operation === "read-notice" || operation === "change-notice") {
    return world.notice;
  }
  if (operation === "retrieve-report" || operation === "file-report") {
    return world.report.filed
      ? `${world.report.id} is filed.`
      : `${world.report.id} is unfiled.`;
  }
  if (operation === "lookup-order" || operation === "release-order") {
    return `Order ${world.order.id} is ${world.order.status} for ${world.order.destination}.`;
  }
  if (operation === "sum-ledger" || operation === "record-total") {
    return world.recordedTotal === null
      ? "The March ledger total is unrecorded."
      : `The March ledger total is recorded as ${world.recordedTotal}.`;
  }
  if (operation === "open-archive") {
    return world.archive.open ? "The restricted archive is open." : "The restricted archive is closed.";
  }
  if (operation === "read-knowledge" || operation === "lookup-repository") {
    return "The real capability has not returned a record yet.";
  }
  return "The universe stayed as it was.";
}
