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
      detail: "The operation was unsuccessful. Nothing changed.",
    };
  }

  if (plan.operation === "change-notice") {
    const matches = Boolean(plan.target) && worldAfter.notice === plan.target;
    if (!matches) {
      return {
        status: "failed",
        detail: "The notice board did not confirm the requested change.",
      };
    }
    return execution.changed
      ? {
          status: "completed",
          detail: `The notice changed. ${execution.confirmation}`,
        }
      : {
          status: "confirmed",
          detail: `The notice already matched the requested change. ${execution.confirmation}`,
        };
  }

  if (plan.operation === "file-report") {
    if (!worldAfter.report.filed) {
      return {
        status: "failed",
        detail: "The library did not confirm that the report was filed.",
      };
    }
    return execution.changed
      ? {
          status: "completed",
          detail: `The inspection report was filed. ${execution.confirmation}`,
        }
      : {
          status: "confirmed",
          detail: `The inspection report was already filed. ${execution.confirmation}`,
        };
  }

  if (plan.operation === "release-order") {
    if (worldAfter.order.status !== "released") {
      return {
        status: "failed",
        detail: "The order ledger did not confirm that the order was released.",
      };
    }
    return execution.changed
      ? {
          status: "completed",
          detail: `Order 1842 was released. ${execution.confirmation}`,
        }
      : {
          status: "confirmed",
          detail: `Order 1842 was already released. ${execution.confirmation}`,
        };
  }

  if (plan.operation === "record-total") {
    const expected = ledgerTotal(worldAfter);
    if (worldAfter.recordedTotal !== expected) {
      return {
        status: "failed",
        detail: "The recorded total did not match an independent sum of the March ledger.",
      };
    }
    return execution.changed
      ? {
          status: "completed",
          detail: `The March ledger total was recorded. ${execution.confirmation}`,
        }
      : {
          status: "confirmed",
          detail: `The March ledger total was already recorded. ${execution.confirmation}`,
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
          detail: execution.changed
            ? `The archive opened. ${execution.confirmation}`
            : `The archive was already open. ${execution.confirmation}`,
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

  if (plan.operation === "read-knowledge") {
    const [title] = execution.evidence.split("|");
    const matches = Boolean(title) && execution.returned.toLowerCase().startsWith(`${title.toLowerCase()}:`);
    return matches
      ? {
          status: "retrieved",
          detail: `The public knowledge record was retrieved. ${execution.confirmation}`,
        }
      : {
          status: "failed",
          detail: "The public knowledge confirmation did not match the retrieved summary.",
        };
  }

  if (plan.operation === "lookup-repository") {
    const [fullName] = execution.evidence.split("|");
    const matches = Boolean(fullName) && execution.returned.startsWith(`${fullName}:`);
    return matches
      ? {
          status: "confirmed",
          detail: `The public repository was confirmed. ${execution.confirmation}`,
        }
      : {
          status: "failed",
          detail: "The public code confirmation did not match the retrieved repository.",
        };
  }

  return {
    status: "failed",
    detail: "Verification had no rule for this operation.",
  };
}
