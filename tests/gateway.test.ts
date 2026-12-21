import { beforeEach, describe, expect, it } from "vitest";
import {
  authorize,
  beginAction,
  createSession,
  decideApproval,
  dispatch,
  propose,
  resetDevice,
  resetIds,
  runToCompletion,
  step,
  verify,
} from "../lib/tap/gateway";
import { parseHostedProposal } from "../lib/tap/hosted";

const relocate = "Move tote T-17 from staging to inspection";
const restricted = "Move tote T-17 to the restricted bay";

beforeEach(() => {
  resetIds();
});

describe("TAP gateway", () => {
  it("lets either reference model relocate a tote on either device through one action contract", async () => {
    const runs = await Promise.all(
      [
        { modelId: "helix" as const, deviceId: "atlas-arm-1" as const },
        { modelId: "northstar" as const, deviceId: "atlas-arm-1" as const },
        { modelId: "helix" as const, deviceId: "meridian-gantry-1" as const },
        { modelId: "northstar" as const, deviceId: "meridian-gantry-1" as const },
      ].map((item) =>
        runToCompletion({
          ...item,
          actorId: "agent.warehouse",
          intent: relocate,
        }),
      ),
    );

    for (const session of runs) {
      expect(session.state).toBe("succeeded");
      expect(session.verification?.outcome).toBe("verified");
      expect(session.proposal?.action.name).toBe("object.relocate");
      expect(session.proposal?.action.parameters).toEqual({
        objectId: "T-17",
        destination: "inspection",
      });
      expect(session.worlds[session.deviceId].objectZone).toBe("inspection");
      expect(session.frames.length).toBeGreaterThan(0);
    }

    expect(runs[0].proposal?.action.constraints.maxSpeed).toBe(0.4);
    expect(runs[1].proposal?.action.constraints.maxSpeed).toBe(0.25);
    expect(runs[0].frames[0].command.dialect).toBe("atlas.arm.v2");
    expect(runs[2].frames[0].command.dialect).toBe("meridian.rpc.v1");
    expect(runs[0].frames[0].command.step).not.toBe(runs[2].frames[0].command.step);
  });

  it("denies a visitor before any vendor command is issued", async () => {
    const session = await runToCompletion({
      modelId: "helix",
      deviceId: "atlas-arm-1",
      actorId: "agent.visitor",
      intent: relocate,
    });

    expect(session.state).toBe("failed");
    expect(session.decision?.effect).toBe("deny");
    expect(session.frames).toHaveLength(0);
    expect(session.worlds["atlas-arm-1"].objectZone).toBe("staging");
    expect(session.verification).toBeNull();
  });

  it("holds a restricted-bay move until an operator decides", async () => {
    const pending = await runToCompletion({
      modelId: "northstar",
      deviceId: "meridian-gantry-1",
      actorId: "agent.warehouse",
      intent: restricted,
    });
    expect(pending.approval).toBe("pending");
    expect(pending.state).toBe("proposed");
    expect(pending.frames).toHaveLength(0);
    expect(pending.worlds["meridian-gantry-1"].objectZone).toBe("staging");

    const rejected = await runToCompletion({
      modelId: "northstar",
      deviceId: "meridian-gantry-1",
      actorId: "agent.warehouse",
      intent: restricted,
      approval: "reject",
    });
    expect(rejected.state).toBe("failed");
    expect(rejected.approval).toBe("rejected");
    expect(rejected.frames).toHaveLength(0);

    const approved = await runToCompletion({
      modelId: "northstar",
      deviceId: "meridian-gantry-1",
      actorId: "agent.warehouse",
      intent: restricted,
      approval: "approve",
    });
    expect(approved.state).toBe("succeeded");
    expect(approved.verification?.outcome).toBe("verified");
    expect(approved.worlds["meridian-gantry-1"].objectZone).toBe("restricted");
  });

  it("fails verification when sensors disagree with the controller acknowledgement", async () => {
    const session = await runToCompletion({
      modelId: "helix",
      deviceId: "atlas-arm-1",
      actorId: "agent.warehouse",
      intent: relocate,
      fault: "sensor_mismatch",
    });

    expect(session.state).toBe("failed");
    expect(session.verification?.outcome).toBe("failed");
    expect(session.worlds["atlas-arm-1"].objectZone).toBe("inspection");
    expect(session.sensors?.objectZone).toBe("staging");
    expect(session.controllerClaim).toMatch(/complete/i);
  });

  it("reports unknown when telemetry is missing", async () => {
    const session = await runToCompletion({
      modelId: "helix",
      deviceId: "meridian-gantry-1",
      actorId: "agent.warehouse",
      intent: relocate,
      fault: "telemetry_lost",
    });

    expect(session.state).toBe("unknown");
    expect(session.verification?.outcome).toBe("unknown");
    expect(session.sensors?.available).toBe(false);
  });

  it("aborts on emergency stop and does not mark the action successful", async () => {
    const session = await runToCompletion({
      modelId: "helix",
      deviceId: "atlas-arm-1",
      actorId: "agent.warehouse",
      intent: relocate,
      fault: "estop",
    });

    expect(session.state).toBe("aborted");
    expect(session.worlds["atlas-arm-1"].estop).toBe(true);
    expect(session.worlds["atlas-arm-1"].objectZone).toBe("staging");
    expect(session.worlds["atlas-arm-1"].held).toBe(true);
    expect(session.verification?.outcome).toBe("failed");
  });

  it("does not move the tote again when the postcondition is already true", async () => {
    const first = await runToCompletion({
      modelId: "helix",
      deviceId: "atlas-arm-1",
      actorId: "agent.warehouse",
      intent: relocate,
    });
    expect(first.state).toBe("succeeded");

    let second = beginAction(first, {
      modelId: "northstar",
      deviceId: "atlas-arm-1",
      actorId: "agent.warehouse",
      intent: relocate,
      fault: "none",
    });
    second = propose(second);
    second = authorize(second);
    second = dispatch(second);

    expect(second.replayed).toBe(true);
    expect(second.frames).toHaveLength(0);
    expect(second.state).toBe("succeeded");
    expect(second.worlds["atlas-arm-1"].objectZone).toBe("inspection");
  });

  it("executes again with the other model after the cell is restored", async () => {
    const first = await runToCompletion({
      modelId: "helix",
      deviceId: "atlas-arm-1",
      actorId: "agent.warehouse",
      intent: relocate,
    });
    let second = resetDevice(first, "atlas-arm-1");
    second = beginAction(second, {
      modelId: "northstar",
      deviceId: "atlas-arm-1",
      actorId: "agent.warehouse",
      intent: relocate,
      fault: "none",
    });
    second = propose(second);
    second = authorize(second);
    second = dispatch(second);
    while (!second.executionComplete) second = step(second);
    second = verify(second);

    expect(second.replayed).toBe(false);
    expect(second.modelId).toBe("northstar");
    expect(second.frames[0].command.dialect).toBe("atlas.arm.v2");
    expect(second.state).toBe("succeeded");
    expect(second.worlds["atlas-arm-1"].objectZone).toBe("inspection");
  });

  it("refuses an unmapped sentence without contacting a device", async () => {
    const session = await runToCompletion({
      modelId: "helix",
      deviceId: "atlas-arm-1",
      actorId: "agent.warehouse",
      intent: "Write a poem about the warehouse",
    });
    expect(session.state).toBe("failed");
    expect(session.proposal).toBeNull();
    expect(session.frames).toHaveLength(0);
  });

  it("verifies a status read without moving the tote", async () => {
    const session = await runToCompletion({
      modelId: "northstar",
      deviceId: "meridian-gantry-1",
      actorId: "agent.warehouse",
      intent: "Read device status",
    });
    expect(session.state).toBe("succeeded");
    expect(session.proposal?.action.name).toBe("device.status");
    expect(session.worlds["meridian-gantry-1"].objectZone).toBe("staging");
    expect(session.frames[0].command.dialect).toBe("meridian.rpc.v1");
  });

  it("keeps operator approval on the gateway path", () => {
    let session = beginAction(createSession(), {
      modelId: "helix",
      deviceId: "atlas-arm-1",
      actorId: "agent.warehouse",
      intent: restricted,
    });
    session = propose(session);
    session = authorize(session);
    expect(session.approval).toBe("pending");
    session = decideApproval(session, true);
    session = dispatch(session);
    while (!session.executionComplete) session = step(session);
    session = verify(session);
    expect(session.state).toBe("succeeded");
  });

  it("accepts a hosted-model proposal only when it matches the TAP contract", () => {
    expect(
      parseHostedProposal({
        action: "object.relocate",
        objectId: "T-17",
        destination: "inspection",
      }),
    ).toEqual({
      action: "object.relocate",
      objectId: "T-17",
      destination: "inspection",
    });
    expect(parseHostedProposal({ action: "device.status" })).toEqual({
      action: "device.status",
    });
    expect(
      parseHostedProposal({
        action: "object.relocate",
        objectId: "T-17",
        destination: "the moon",
      }),
    ).toEqual({
      error: "The hosted model did not name a declared destination zone.",
    });
  });
});
