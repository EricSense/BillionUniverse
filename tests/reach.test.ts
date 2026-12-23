import { beforeEach, describe, expect, it } from "vitest";
import { createUniverse, decideReach, reach, resetIds } from "@/lib/reach/engine";
import { planIntention } from "@/lib/reach/intelligence";

describe("Digital Reach", () => {
  beforeEach(() => {
    resetIds();
  });

  it("reads the public notice and confirms the posted rule", () => {
    const start = createUniverse();
    const { outcome } = reach(start, "ken", "Read the notice");
    expect(outcome.status).toBe("confirmed");
    expect(outcome.returned).toBe(start.world.notice);
    expect(outcome.permissionUsed).toBe("public-read");
    expect(outcome.steps.map((step) => step.name)).toEqual([
      "discover",
      "connect",
      "execute",
      "return",
      "verify",
    ]);
  });

  it("retrieves the inspection report and verifies the file", () => {
    const { outcome } = reach(createUniverse(), "mira", "Retrieve the inspection report");
    expect(outcome.status).toBe("retrieved");
    expect(outcome.returned).toContain("DOC-19");
    expect(outcome.accountable).toContain("requested file was retrieved");
  });

  it("looks up order 1842 and returns the ledger record", () => {
    const { outcome } = reach(createUniverse(), "mira", "Look up order 1842");
    expect(outcome.status).toBe("confirmed");
    expect(outcome.returned).toContain("packed");
    expect(outcome.returned).toContain("North pier");
  });

  it("totals the March ledger on the compute mill", () => {
    const { outcome } = reach(createUniverse(), "mira", "Total the March ledger");
    expect(outcome.status).toBe("confirmed");
    expect(outcome.returned).toBe("March ledger total is 130.");
  });

  it("denies Ken a service he is not allowed to use", () => {
    const start = createUniverse();
    const { outcome, state } = reach(start, "ken", "Retrieve the inspection report");
    expect(outcome.status).toBe("denied");
    expect(outcome.returned).toBe("Nothing came back.");
    expect(state.world).toEqual(start.world);
  });

  it("holds the restricted archive until Ruth decides", () => {
    const asked = reach(createUniverse(), "mira", "Open the restricted archive");
    expect(asked.outcome.status).toBe("pending");
    expect(asked.state.world.archive.open).toBe(false);
    expect(asked.outcome.accountable).toContain("Permission was required");

    expect(() => decideReach(asked.state, "mira", asked.outcome.id, true)).toThrow(
      /cannot approve/,
    );

    const approved = decideReach(asked.state, "ruth", asked.outcome.id, true);
    expect(approved.outcome.status).toBe("completed");
    expect(approved.state.world.archive.open).toBe(true);
    expect(approved.outcome.returned).toContain("outbound release 19-A");
    expect(approved.state.outcomes.filter((item) => item.id === asked.outcome.id)).toHaveLength(1);
  });

  it("leaves the archive closed when Ruth refuses", () => {
    const asked = reach(createUniverse(), "mira", "Open the restricted archive");
    const refused = decideReach(asked.state, "ruth", asked.outcome.id, false);
    expect(refused.outcome.status).toBe("denied");
    expect(refused.state.world.archive.open).toBe(false);
    expect(refused.outcome.accountable).toContain("stayed closed");
  });

  it("returns unknown when no digital capability matches", () => {
    const start = createUniverse();
    const { outcome, state } = reach(start, "mira", "Find a tide table for Europa");
    expect(outcome.status).toBe("unknown");
    expect(outcome.accountable).toContain("Nothing changed");
    expect(state.world).toEqual(start.world);
  });

  it("plans a retrieve separately from a notice read", () => {
    expect(planIntention("Read the notice").operation).toBe("read-notice");
    expect(planIntention("Retrieve the inspection report").operation).toBe("retrieve-report");
  });
});
