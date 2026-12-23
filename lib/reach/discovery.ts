import { serviceById } from "./universe";
import type { DigitalService, Plan } from "./types";

export function discover(plan: Plan): DigitalService | null {
  if (!plan.serviceId) return null;
  return serviceById(plan.serviceId) ?? null;
}
