import { describe, expect, it } from "vitest";
import { createUniverse, decideReach, reach, viewFor } from "@/lib/reach/engine";
import { planIntention } from "@/lib/reach/intelligence";
import { CLOSED_NOTICE, OPEN_NOTICE } from "@/lib/reach/universe";

describe("Billion Universe change", () => {

  it("changes the public notice and verifies the new text", () => {
    const start = createUniverse();
    const { outcome, state } = reach(
      start,
      "mira",
      "Change the notice to say the harbor is open",
    );
    expect(outcome.status).toBe("completed");
    expect(outcome.changed).toBe(true);
    expect(outcome.before).toBe(CLOSED_NOTICE);
    expect(outcome.after).toBe(OPEN_NOTICE);
    expect(state.world.notice).toBe(OPEN_NOTICE);
    expect(outcome.permissionUsed).toBe("service-change");
    expect(outcome.found).toBe("Notice board");
  });

  it("files the inspection report and confirms the library state", () => {
    const { outcome, state } = reach(createUniverse(), "mira", "File the inspection report");
    expect(outcome.status).toBe("completed");
    expect(outcome.changed).toBe(true);
    expect(state.world.report.filed).toBe(true);
    expect(outcome.after).toBe("DOC-19 is filed.");
  });

  it("releases order 1842 and returns the ledger change", () => {
    const { outcome, state } = reach(createUniverse(), "mira", "Release order 1842");
    expect(outcome.status).toBe("completed");
    expect(state.world.order.status).toBe("released");
    expect(outcome.returned).toContain("released");
  });

  it("records the March ledger total against an independent sum", () => {
    const { outcome, state } = reach(createUniverse(), "mira", "Record the March ledger total");
    expect(outcome.status).toBe("completed");
    expect(state.world.recordedTotal).toBe(130);
    expect(outcome.returned).toBe("March ledger total is recorded as 130.");
  });

  it("reads the public notice without changing the universe", () => {
    const start = createUniverse();
    const { outcome, state } = reach(start, "ken", "Read the notice");
    expect(outcome.status).toBe("confirmed");
    expect(outcome.returned).toBe(start.world.notice);
    expect(outcome.changed).toBe(false);
    expect(outcome.permissionUsed).toBe("public-read");
    expect(state.world).toEqual(start.world);
  });

  it("retrieves the inspection report and verifies the file", () => {
    const { outcome } = reach(createUniverse(), "mira", "Retrieve the inspection report");
    expect(outcome.status).toBe("retrieved");
    expect(outcome.returned).toContain("DOC-19");
    expect(outcome.changed).toBe(false);
  });

  it("denies Ken a change he is not allowed to make", () => {
    const start = createUniverse();
    const { outcome, state } = reach(
      start,
      "ken",
      "Change the notice to say the harbor is open",
    );
    expect(outcome.status).toBe("denied");
    expect(outcome.changed).toBe(false);
    expect(outcome.accountable).toContain("Nothing changed");
    expect(state.world).toEqual(start.world);
  });

  it("redacts the universe view for a visitor", () => {
    const asked = reach(createUniverse(), "mira", "Look up order 1842");
    const view = viewFor(asked.state, "ken");
    expect(view.world.order.status).toBe("");
    expect(view.world.order.destination).toBe("");
    expect(view.world.report.body).toBe("");
    expect(view.outcomes).toHaveLength(0);
    expect(view.world.notice).toBe(asked.state.world.notice);
  });

  it("does not reveal a protected record when Ken is denied", () => {
    const { outcome } = reach(createUniverse(), "ken", "Look up order 1842");
    expect(outcome.status).toBe("denied");
    expect(outcome.returned).toBe("Nothing came back.");
    expect(outcome.before).toBe("This capability stayed closed.");
    expect(outcome.after).toBe("This capability stayed closed.");
    expect(outcome.before).not.toContain("packed");
    expect(outcome.after).not.toContain("North pier");
  });

  it("holds the restricted archive until Ruth decides", () => {
    const asked = reach(createUniverse(), "mira", "Open the restricted archive");
    expect(asked.outcome.status).toBe("pending");
    expect(asked.state.world.archive.open).toBe(false);
    expect(asked.outcome.changed).toBe(false);
    expect(asked.outcome.accountable).toContain("Permission was required");

    expect(() => decideReach(asked.state, "mira", asked.outcome.id, true)).toThrow(
      /cannot approve/,
    );

    const approved = decideReach(asked.state, "ruth", asked.outcome.id, true);
    expect(approved.outcome.status).toBe("completed");
    expect(approved.outcome.changed).toBe(true);
    expect(approved.state.world.archive.open).toBe(true);
    expect(approved.outcome.after).toBe("The restricted archive is open.");
    expect(approved.state.outcomes.filter((item) => item.id === asked.outcome.id)).toHaveLength(1);
  });

  it("leaves the archive closed when Ruth refuses", () => {
    const asked = reach(createUniverse(), "mira", "Open the restricted archive");
    const refused = decideReach(asked.state, "ruth", asked.outcome.id, false);
    expect(refused.outcome.status).toBe("denied");
    expect(refused.outcome.changed).toBe(false);
    expect(refused.state.world.archive.open).toBe(false);
    expect(refused.outcome.accountable).toContain("stayed closed");
  });

  it("returns unknown when no capability can carry the change", () => {
    const start = createUniverse();
    const { outcome, state } = reach(start, "mira", "Change the tides on Europa");
    expect(outcome.status).toBe("unknown");
    expect(outcome.accountable).toContain("Nothing changed");
    expect(state.world).toEqual(start.world);
  });

  it("reports that a repeated change is already true", () => {
    const first = reach(
      createUniverse(),
      "mira",
      "Change the notice to say the harbor is open",
    );
    const second = reach(first.state, "mira", "Change the notice to say the harbor is open");
    expect(second.outcome.status).toBe("confirmed");
    expect(second.outcome.changed).toBe(false);
    expect(second.state.world.notice).toBe(OPEN_NOTICE);
  });

  it("keeps a unique id for every recorded change", () => {
    const first = reach(createUniverse(), "mira", "File the inspection report");
    const second = reach(first.state, "mira", "Change the tides on Europa");
    expect(first.outcome.id).toBe("reach_0001");
    expect(second.outcome.id).toBe("reach_0002");
    expect(second.state.outcomes.map((item) => item.id)).toEqual(["reach_0002", "reach_0001"]);
  });

  it("plans a notice change separately from a notice read", () => {
    expect(planIntention("Read the notice").operation).toBe("read-notice");
    expect(planIntention("Change the notice to say the harbor is open").operation).toBe(
      "change-notice",
    );
    expect(planIntention("File the inspection report").operation).toBe("file-report");
    expect(planIntention("Retrieve the inspection report").operation).toBe("retrieve-report");
  });
});
