import { ledgerTotal } from "./universe";
import type { DigitalWorld, OutcomeStatus, Plan } from "./types";
import type { Execution } from "./execution";

export interface Verification {
  status: OutcomeStatus;
  detail: string;
}

export function verify(
  plan: Plan,
  execution: Execution,
  worldAfter: DigitalWorld,
): Verification {
  if (!execution.ok) {
    return {
      status: "failed",
      detail: "The operation was unsuccessful.",
    };
  }

  if (plan.operation === "retrieve-report") {
    const matches = execution.returned.includes(worldAfter.report.id);
    return matches
      ? {
          status: "retrieved",
          detail: `The requested file was retrieved. ${execution.confirmation}`,
        }
      : {
          status: "failed",
          detail: "The library confirmation did not match the retrieved file.",
        };
  }

  if (plan.operation === "sum-ledger") {
    const expected = `March ledger total is ${ledgerTotal(worldAfter)}.`;
    return execution.returned === expected
      ? {
          status: "confirmed",
          detail: `The external service confirmed completion. ${execution.confirmation}`,
        }
      : {
          status: "failed",
          detail: "The compute mill result did not match an independent total.",
        };
  }

  if (plan.operation === "open-archive") {
    return worldAfter.archive.open
      ? {
          status: "completed",
          detail: `The request was completed. ${execution.confirmation}`,
        }
      : {
          status: "failed",
          detail: "The archive did not confirm that it opened.",
        };
  }

  if (plan.operation === "lookup-order" || plan.operation === "read-notice") {
    return {
      status: "confirmed",
      detail: `The external service confirmed completion. ${execution.confirmation}`,
    };
  }

  return {
    status: "failed",
    detail: "Verification had no rule for this operation.",
  };
}
