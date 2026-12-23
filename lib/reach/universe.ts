import type { DigitalService, DigitalWorld, Person, PersonId } from "./types";

export const PEOPLE: Person[] = [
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
    summary: "Public information posted for anyone allowed to read.",
    aliases: ["notice", "notice board", "rule"],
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
    summary: "A database of orders.",
    aliases: ["order 1842", "order", "ledger lookup", "1842"],
  },
  {
    id: "compute-mill",
    name: "Compute mill",
    kind: "compute",
    summary: "A remote computer that can total the March ledger.",
    aliases: ["march ledger", "compute", "total", "sum", "add the march"],
  },
  {
    id: "restricted-archive",
    name: "Restricted archive",
    kind: "archive",
    summary: "A closed digital archive. Opening it waits for the keeper.",
    aliases: ["restricted archive", "archive", "restricted"],
  },
];

export function startingWorld(): DigitalWorld {
  return {
    notice: "A retrieved document is complete only when the library confirms the file.",
    report: {
      id: "DOC-19",
      title: "Inspection report",
      body: "Seal checked. Crate released to outbound.",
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
  return value === "mira" || value === "ken" || value === "ruth";
}

export function serviceById(id: string): DigitalService | undefined {
  return SERVICES.find((service) => service.id === id);
}

export function ledgerTotal(world: DigitalWorld): number {
  return world.ledger.reduce((sum, line) => sum + line.amount, 0);
}
