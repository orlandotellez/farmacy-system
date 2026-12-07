/* Role labels, generic access checks and the capability matrix that drives navigation. */
import type { Role } from "@/lib/api";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrador",
  farmaceutico: "Farmacéutico",
  cajero: "Cajero",
  bodeguero: "Bodeguero",
};

export type Capability = "users" | "inventory" | "sales" | "reports" | "settings";

export const ROLE_CAPABILITIES: Record<Capability, readonly Role[]> = {
  users: ["admin"],
  inventory: ["admin", "farmaceutico", "bodeguero"],
  sales: ["admin", "farmaceutico", "cajero"],
  reports: ["admin", "farmaceutico"],
  settings: ["admin"],
};

export function canAccess(role: Role | undefined, allowed: readonly Role[] | "all"): boolean {
  if (!role) return false;
  if (allowed === "all") return true;
  return allowed.includes(role);
}

function hasCapability(role: Role | undefined, capability: Capability): boolean {
  return canAccess(role, ROLE_CAPABILITIES[capability]);
}

export function canManageUsers(role: Role | undefined): boolean {
  return hasCapability(role, "users");
}

export function canManageInventory(role: Role | undefined): boolean {
  return hasCapability(role, "inventory");
}

export function canSell(role: Role | undefined): boolean {
  return hasCapability(role, "sales");
}

export function canViewReports(role: Role | undefined): boolean {
  return hasCapability(role, "reports");
}

export function canManageSettings(role: Role | undefined): boolean {
  return hasCapability(role, "settings");
}
