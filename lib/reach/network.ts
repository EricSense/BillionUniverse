import type { DigitalService, Person, Plan } from "./types";

export interface Connection {
  established: boolean;
  permissionUsed: string;
  detail: string;
  needsApproval: boolean;
}

export function connect(
  person: Person,
  service: DigitalService,
  plan: Plan,
): Connection {
  if (plan.operation === "read-notice") {
    if (!person.canReadPublic) {
      return {
        established: false,
        permissionUsed: "none",
        detail: `${person.name} is not allowed to read public information.`,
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
        detail: `${person.name} is not allowed to open the restricted archive.`,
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

  if (!person.canUseServices) {
    return {
      established: false,
      permissionUsed: "none",
      detail: `${person.name} is not allowed to use ${service.name}.`,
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
