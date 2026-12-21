import { ACTORS, DEVICES, MODELS } from "@/lib/tap/catalog";
import { hostedModelConfigured } from "@/lib/tap/hosted";
import { TAP_VERSION } from "@/lib/tap/types";

export function GET() {
  const hosted = hostedModelConfigured();
  return Response.json({
    tap: TAP_VERSION,
    hostedModel: hosted,
    models: Object.values(MODELS)
      .filter((model) => model.id !== "hosted" || hosted)
      .map((model) => ({
        id: model.id,
        name: model.name,
        role: model.role,
      })),
    actors: Object.values(ACTORS).map((actor) => ({
      id: actor.id,
      name: actor.name,
      organization: actor.organization,
      scopes: actor.scopes,
      devices: actor.devices,
    })),
    devices: Object.values(DEVICES).map((device) => ({
      id: device.id,
      name: device.name,
      manufacturer: device.manufacturer,
      dialect: device.dialect,
      cell: device.cell,
      capabilities: device.capabilities,
    })),
  });
}
