import { ledgerTotal } from "./universe";
import type { DigitalWorld, Plan } from "./types";

export interface Execution {
  ok: boolean;
  confirmation: string;
  returned: string;
  world: DigitalWorld;
  changed: boolean;
}

export function execute(world: DigitalWorld, plan: Plan): Execution {
  if (plan.operation === "read-notice") {
    return {
      ok: true,
      confirmation: "Notice board returned the posted rule.",
      returned: world.notice,
      world,
      changed: false,
    };
  }

  if (plan.operation === "retrieve-report") {
    return {
      ok: true,
      confirmation: `Public library confirmed file ${world.report.id}.`,
      returned: `${world.report.title} (${world.report.id}): ${world.report.body}`,
      world,
      changed: false,
    };
  }

  if (plan.operation === "lookup-order") {
    return {
      ok: true,
      confirmation: `Order ledger confirmed order ${world.order.id}.`,
      returned: `Order ${world.order.id} is ${world.order.status} for ${world.order.destination}.`,
      world,
      changed: false,
    };
  }

  if (plan.operation === "sum-ledger") {
    const total = ledgerTotal(world);
    return {
      ok: true,
      confirmation: `Compute mill confirmed the March ledger total.`,
      returned: `March ledger total is ${total}.`,
      world,
      changed: false,
    };
  }

  if (plan.operation === "open-archive") {
    if (world.archive.open) {
      return {
        ok: true,
        confirmation: "Restricted archive was already open.",
        returned: world.archive.body,
        world,
        changed: false,
      };
    }
    const next = {
      ...world,
      archive: { ...world.archive, open: true },
    };
    return {
      ok: true,
      confirmation: "Restricted archive confirmed the open.",
      returned: next.archive.body,
      world: next,
      changed: true,
    };
  }

  return {
    ok: false,
    confirmation: "No operation ran.",
    returned: "Nothing came back.",
    world,
    changed: false,
  };
}
