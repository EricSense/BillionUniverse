import type { DigitalService, Person, Plan } from "./types";

export interface Connection {
  established: boolean;
  permissionUsed: string;
  detail: string;
  needsApproval: boolean;
}

const READ_OPERATIONS = new Set([
  "read-notice",
  "retrieve-report",
  "lookup-order",
  "sum-ledger",
]);
const PUBLIC_OPERATIONS = new Set(["read-notice", "read-knowledge", "lookup-repository"]);

function notAllowed(person: Person, action: string): string {
  return person.id === "you"
    ? `You are not allowed to ${action}.`
    : `${person.name} is not allowed to ${action}.`;
}

export function connect(
  person: Person,
  service: DigitalService,
  plan: Plan,
): Connection {
  if (plan.operation && PUBLIC_OPERATIONS.has(plan.operation)) {
    if (!person.canReadPublic) {
      return {
        established: false,
        permissionUsed: "none",
        detail: notAllowed(person, "read public information"),
        needsApproval: false,
      };
    }
    if (
      (plan.operation === "read-knowledge" || plan.operation === "lookup-repository") &&
      !plan.target
    ) {
      return {
        established: false,
        permissionUsed: "none",
        detail: "The ask did not name a public record Reach can retrieve.",
        needsApproval: false,
      };
    }
    return {
      established: true,
      permissionUsed: "public-read",
      detail: `Connected to ${service.name} with public-read.`,
      needsApproval: false,
    };
  }

  if (plan.operation === "open-archive") {
    if (!person.canUseServices) {
      return {
        established: false,
        permissionUsed: "none",
        detail: notAllowed(person, "open the restricted archive"),
        needsApproval: false,
      };
    }
    return {
      established: false,
      permissionUsed: "archive-request",
      detail: "Access to the restricted archive waits for Ruth Calder.",
      needsApproval: true,
    };
  }

  if (plan.operation && !READ_OPERATIONS.has(plan.operation) && !person.canUseServices) {
    return {
      established: false,
      permissionUsed: "none",
      detail: notAllowed(person, `change ${service.name}`),
      needsApproval: false,
    };
  }

  if (!person.canUseServices) {
    return {
      established: false,
      permissionUsed: "none",
      detail: notAllowed(person, `use ${service.name}`),
      needsApproval: false,
    };
  }

  if (plan.operation && !READ_OPERATIONS.has(plan.operation)) {
    return {
      established: true,
      permissionUsed: "service-change",
      detail: `Connected to ${service.name} with service-change.`,
      needsApproval: false,
    };
  }

  return {
    established: true,
    permissionUsed: "service-use",
    detail: `Connected to ${service.name} with service-use.`,
    needsApproval: false,
  };
}
