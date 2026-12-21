import { DEVICES, HOME, zoneCenter } from "./catalog";
import type {
  CellWorld,
  DeviceId,
  ExecutionFrame,
  TapProposal,
  VendorCommand,
} from "./types";

function cloneWorld(world: CellWorld): CellWorld {
  return {
    ...world,
    object: { ...world.object },
    effector: { ...world.effector },
  };
}

function atlasCommand(
  step: string,
  payload: VendorCommand["payload"],
): VendorCommand {
  return { dialect: "atlas.arm.v2", step, payload };
}

function meridianCommand(
  step: string,
  payload: VendorCommand["payload"],
): VendorCommand {
  return { dialect: "meridian.rpc.v1", step, payload };
}

function statusFrame(world: CellWorld, deviceId: DeviceId): ExecutionFrame {
  const device = DEVICES[deviceId];
  const command =
    device.kind === "arm"
      ? atlasCommand("STATUS.POLL", {
          cell: device.cell,
          include: "ready,estop",
        })
      : meridianCommand("status.get", {
          unit: device.id,
          fields: "ready,estop",
        });

  return {
    index: 0,
    label: "Read device status",
    command,
    world: cloneWorld(world),
    claimed: `${device.name} controller reported ready=${world.ready} estop=${world.estop}.`,
  };
}

function relocateFrames(
  world: CellWorld,
  deviceId: DeviceId,
  destination: NonNullable<TapProposal["action"]["parameters"]["destination"]>,
  maxSpeed: number,
): ExecutionFrame[] {
  const device = DEVICES[deviceId];
  const source = zoneCenter(world.objectZone);
  const dest = zoneCenter(destination);
  const frames: ExecutionFrame[] = [];

  const push = (
    label: string,
    command: VendorCommand,
    next: CellWorld,
    claimed: string,
  ) => {
    frames.push({
      index: frames.length,
      label,
      command,
      world: cloneWorld(next),
      claimed,
    });
  };

  const approach = cloneWorld(world);
  approach.effector = { ...source };
  approach.gripper = "open";
  approach.held = false;
  approach.object = { ...source };

  const grasp = cloneWorld(approach);
  grasp.gripper = device.kind === "arm" ? "closed" : "vacuum";
  grasp.held = true;
  grasp.object = { ...source };

  const carry = cloneWorld(grasp);
  carry.effector = { ...dest };
  carry.object = { ...dest };

  const release = cloneWorld(carry);
  release.gripper = "open";
  release.held = false;
  release.objectZone = destination;
  release.object = { ...dest };

  const home = cloneWorld(release);
  home.effector = { ...HOME };

  if (device.kind === "arm") {
    push(
      "Approach the tote",
      atlasCommand("ARM.MOVE", {
        frame: "cell",
        x: source.x,
        y: source.y,
        speed: maxSpeed,
      }),
      approach,
      "Atlas controller accepted the approach.",
    );
    push(
      "Close the gripper",
      atlasCommand("GRIP.CLOSE", { force: 12, object: world.objectId }),
      grasp,
      "Atlas controller accepted the grasp.",
    );
    push(
      "Carry to the destination",
      atlasCommand("ARM.MOVE", {
        frame: "cell",
        x: dest.x,
        y: dest.y,
        speed: maxSpeed,
      }),
      carry,
      "Atlas controller accepted the carry.",
    );
    push(
      "Open the gripper",
      atlasCommand("GRIP.OPEN", { object: world.objectId }),
      release,
      "Atlas controller reported the tote released.",
    );
    push(
      "Return to home",
      atlasCommand("ARM.HOME", { x: HOME.x, y: HOME.y }),
      home,
      "Atlas controller reported the action complete.",
    );
  } else {
    push(
      "Traverse to the tote",
      meridianCommand("gantry.goto", {
        x: source.x,
        y: source.y,
        feed: maxSpeed,
      }),
      approach,
      "Meridian controller accepted the traverse.",
    );
    push(
      "Engage vacuum",
      meridianCommand("vacuum.set", { state: "on", payload: world.objectId }),
      grasp,
      "Meridian controller accepted vacuum engage.",
    );
    push(
      "Traverse to the destination",
      meridianCommand("gantry.goto", {
        x: dest.x,
        y: dest.y,
        feed: maxSpeed,
      }),
      carry,
      "Meridian controller accepted the destination traverse.",
    );
    push(
      "Release vacuum",
      meridianCommand("vacuum.set", { state: "off", payload: world.objectId }),
      release,
      "Meridian controller reported the tote released.",
    );
    push(
      "Park the carriage",
      meridianCommand("gantry.home", { x: HOME.x, y: HOME.y }),
      home,
      "Meridian controller reported the action complete.",
    );
  }

  return frames;
}

export function translate(
  world: CellWorld,
  proposal: TapProposal,
): ExecutionFrame[] {
  if (proposal.action.name === "device.status") {
    return [statusFrame(world, proposal.deviceId)];
  }

  const destination = proposal.action.parameters.destination;
  if (!destination) return [];
  return relocateFrames(
    world,
    proposal.deviceId,
    destination,
    proposal.action.constraints.maxSpeed,
  );
}

export function dialectFor(deviceId: DeviceId): string {
  return DEVICES[deviceId].dialect;
}
