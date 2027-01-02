import { lookupRepository, readKnowledge } from "./real";
import { ledgerTotal } from "./universe";
import type { DigitalWorld, Plan } from "./types";

export interface Execution {
  ok: boolean;
  confirmation: string;
  returned: string;
  world: DigitalWorld;
  changed: boolean;
  evidence: string;
}

function local(execution: Omit<Execution, "evidence">): Execution {
  return { ...execution, evidence: execution.returned };
}

export async function execute(world: DigitalWorld, plan: Plan): Promise<Execution> {
  if (plan.operation === "read-notice") {
    return local({
      ok: true,
      confirmation: "Notice board returned the posted notice.",
      returned: world.notice,
      world,
      changed: false,
    });
  }

  if (plan.operation === "change-notice") {
    if (!plan.target) {
      return local({
        ok: false,
        confirmation: "The notice change had no target text.",
        returned: "Nothing came back.",
        world,
        changed: false,
      });
    }
    if (world.notice === plan.target) {
      return local({
        ok: true,
        confirmation: "Notice board confirmed the notice already said that.",
        returned: world.notice,
        world,
        changed: false,
      });
    }
    const next = { ...world, notice: plan.target };
    return local({
      ok: true,
      confirmation: "Notice board confirmed the new notice.",
      returned: next.notice,
      world: next,
      changed: true,
    });
  }

  if (plan.operation === "retrieve-report") {
    return local({
      ok: true,
      confirmation: `Public library confirmed file ${world.report.id}.`,
      returned: `${world.report.title} (${world.report.id}): ${world.report.body}`,
      world,
      changed: false,
    });
  }

  if (plan.operation === "file-report") {
    if (world.report.filed) {
      return local({
        ok: true,
        confirmation: `Public library confirmed ${world.report.id} was already filed.`,
        returned: `${world.report.title} (${world.report.id}) is filed.`,
        world,
        changed: false,
      });
    }
    const next = {
      ...world,
      report: { ...world.report, filed: true },
    };
    return local({
      ok: true,
      confirmation: `Public library confirmed ${next.report.id} is filed.`,
      returned: `${next.report.title} (${next.report.id}) is filed.`,
      world: next,
      changed: true,
    });
  }

  if (plan.operation === "lookup-order") {
    return local({
      ok: true,
      confirmation: `Order ledger confirmed order ${world.order.id}.`,
      returned: `Order ${world.order.id} is ${world.order.status} for ${world.order.destination}.`,
      world,
      changed: false,
    });
  }

  if (plan.operation === "release-order") {
    if (world.order.status === "released") {
      return local({
        ok: true,
        confirmation: `Order ledger confirmed order ${world.order.id} was already released.`,
        returned: `Order ${world.order.id} is released for ${world.order.destination}.`,
        world,
        changed: false,
      });
    }
    const next = {
      ...world,
      order: { ...world.order, status: "released" },
    };
    return local({
      ok: true,
      confirmation: `Order ledger confirmed order ${next.order.id} is released.`,
      returned: `Order ${next.order.id} is released for ${next.order.destination}.`,
      world: next,
      changed: true,
    });
  }

  if (plan.operation === "sum-ledger") {
    const total = ledgerTotal(world);
    return local({
      ok: true,
      confirmation: "Compute mill confirmed the March ledger total.",
      returned: `March ledger total is ${total}.`,
      world,
      changed: false,
    });
  }

  if (plan.operation === "record-total") {
    const total = ledgerTotal(world);
    if (world.recordedTotal === total) {
      return local({
        ok: true,
        confirmation: "Compute mill confirmed the March ledger total was already recorded.",
        returned: `March ledger total is recorded as ${total}.`,
        world,
        changed: false,
      });
    }
    const next = { ...world, recordedTotal: total };
    return local({
      ok: true,
      confirmation: "Compute mill confirmed the recorded March ledger total.",
      returned: `March ledger total is recorded as ${total}.`,
      world: next,
      changed: true,
    });
  }

  if (plan.operation === "open-archive") {
    if (world.archive.open) {
      return local({
        ok: true,
        confirmation: "Restricted archive was already open.",
        returned: world.archive.body,
        world,
        changed: false,
      });
    }
    const next = {
      ...world,
      archive: { ...world.archive, open: true },
    };
    return local({
      ok: true,
      confirmation: "Restricted archive confirmed the open.",
      returned: next.archive.body,
      world: next,
      changed: true,
    });
  }

  if (plan.operation === "read-knowledge") {
    if (!plan.target) {
      return local({
        ok: false,
        confirmation: "The ask did not name a public knowledge record.",
        returned: "Nothing came back.",
        world,
        changed: false,
      });
    }
    const record = await readKnowledge(plan.target);
    return {
      ok: record.ok,
      confirmation: record.confirmation,
      returned: record.ok ? `${record.title}: ${record.body}` : "Nothing came back.",
      world,
      changed: false,
      evidence: record.ok ? `${record.title}|${record.source}` : record.confirmation,
    };
  }

  if (plan.operation === "lookup-repository") {
    if (!plan.target) {
      return local({
        ok: false,
        confirmation: "The ask did not name a public repository.",
        returned: "Nothing came back.",
        world,
        changed: false,
      });
    }
    const record = await lookupRepository(plan.target);
    return {
      ok: record.ok,
      confirmation: record.confirmation,
      returned: record.ok ? record.body : "Nothing came back.",
      world,
      changed: false,
      evidence: record.ok ? `${record.title}|${record.source}` : record.confirmation,
    };
  }

  return local({
    ok: false,
    confirmation: "No operation ran.",
    returned: "Nothing came back.",
    world,
    changed: false,
  });
}
