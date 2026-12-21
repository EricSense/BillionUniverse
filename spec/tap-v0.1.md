# Touch Actuation Protocol v0.1

Draft demonstration specification. This document describes the contract exercised by the TouchAI gateway sandbox. It is not a frozen standard and it is not a safety certification.

## Purpose

TAP gives models, agents, and applications one way to request an action on a machine they did not build. The machine keeps its own controller and dialect. TAP carries identity, permission, execution state, and verification evidence.

## Roles

- **Model.** Proposes a TAP action. A proposal is not authorization.
- **Actor.** The identity on whose behalf the action is requested.
- **Gateway.** Validates the proposal, evaluates policy, collects approval when required, dispatches through an adapter, and verifies the outcome.
- **Adapter.** Translates an authorized TAP action into a device dialect.
- **Device controller.** Executes motion and applies its own safety checks.
- **Sensors.** Report observed state after execution.

## Action envelope

A proposal includes:

- `tap`: protocol version
- `actionId` and `traceId`
- `idempotencyKey`
- `actorId`, `modelId`, `deviceId`
- `action.name`: `object.relocate` or `device.status` in this draft
- `action.parameters`
- `action.constraints.maxSpeed`
- `action.postcondition`

## Lifecycle

`proposed` → `authorized` → `queued` → `executing` → `succeeded` | `failed` | `aborted` | `unknown`

Rules:

- A policy denial or an operator rejection ends as `failed` and issues no vendor command.
- A restricted-bay relocate stays `proposed` with approval pending until an operator decides.
- An emergency stop ends as `aborted`.
- Missing telemetry ends as `unknown`. The gateway must not convert missing evidence into success or failure.
- A controller acknowledgement is not verification.

## Policy

The gateway checks, in order:

1. Actor identity
2. Device identity
3. Declared capability
4. Device scope
5. Action scope
6. Parameters
7. Speed constraint
8. Risk tier

A relocate into the restricted bay requires operator approval even when the other checks pass.

## Verification

Verification compares the postcondition with a sensor reading taken after execution.

For `object.relocate`, the reading must show the named object in the destination zone and not held.

For `device.status`, the reading must show the device ready and the emergency stop clear.

If sensors disagree with the controller, the outcome is `failed`.

## Idempotency

If a relocate postcondition is already true, the gateway returns the existing verified result and does not move the object again.

## Safety invariant

TAP does not replace an emergency stop, a safety PLC, a hardware interlock, or a certified protective function. A TAP action is a request to a controlled system.

## Demonstration dialects

- Atlas Arm: `atlas.arm.v2`
- Meridian Gantry: `meridian.rpc.v1`

Both devices declare `object.relocate` and `device.status`.
