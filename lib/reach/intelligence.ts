import type { Plan } from "./types";

function normalize(intention: string): string {
  return intention.toLowerCase();
}

export function planIntention(intention: string): Plan {
  const text = normalize(intention);

  if (/\b(restricted archive|open the archive|open archive)\b/.test(text)) {
    return {
      operation: "open-archive",
      serviceId: "restricted-archive",
      summary: "Open the restricted archive and return the keeper copy.",
    };
  }

  if (/\b(inspection report|retrieve .*report|bring .*report|get .*report)\b/.test(text)) {
    return {
      operation: "retrieve-report",
      serviceId: "public-library",
      summary: "Retrieve the inspection report from the public library.",
    };
  }

  if (/\b(order 1842|look up order|lookup order)\b/.test(text)) {
    return {
      operation: "lookup-order",
      serviceId: "order-ledger",
      summary: "Look up order 1842 in the order ledger.",
    };
  }

  if (/\b(march ledger|total the march|sum the march|add the march|compute)\b/.test(text)) {
    return {
      operation: "sum-ledger",
      serviceId: "compute-mill",
      summary: "Send the March ledger to the compute mill and return the total.",
    };
  }

  if (/\b(notice|rule)\b/.test(text)) {
    return {
      operation: "read-notice",
      serviceId: "notice-board",
      summary: "Read the public notice.",
    };
  }

  return {
    operation: null,
    serviceId: null,
    summary: "No digital capability in this universe matches the intention.",
  };
}
