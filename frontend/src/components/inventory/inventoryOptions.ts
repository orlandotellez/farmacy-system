/* Inventory vocabulary shared by the inventory views: the backend movement
   enum, its labels, the expiry badge thresholds and the stock availability badge. */

import type { BadgeTone, SelectOption } from "@/components/ui";
import type { InventoryMovementType, ProductStock } from "@/lib/api";

export const MOVEMENT_TYPES: InventoryMovementType[] = [
  "entrada",
  "salida",
  "ajuste",
  "venta",
  "merma",
  "devolucion",
];

const MOVEMENT_LABELS: Record<InventoryMovementType, string> = {
  entrada: "Entrada",
  salida: "Salida",
  ajuste: "Ajuste",
  venta: "Venta",
  merma: "Merma",
  devolucion: "Devolución",
};

export const MOVEMENT_TYPE_OPTIONS: SelectOption[] = MOVEMENT_TYPES.map((type) => ({
  value: type,
  label: MOVEMENT_LABELS[type],
}));

export const EXPIRY_ALERT_DAYS = 60;

export function movementTypeLabel(type: InventoryMovementType): string {
  return MOVEMENT_LABELS[type];
}

export function toMovementType(value: string): InventoryMovementType {
  return MOVEMENT_TYPES.find((type) => type === value) ?? "entrada";
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function daysUntil(iso: string): number | null {
  const target = new Date(iso);
  if (Number.isNaN(target.getTime())) return null;
  return Math.round((startOfDay(target) - startOfDay(new Date())) / 24 / 60 / 60 / 1000);
}

export function isExpired(iso: string): boolean {
  const days = daysUntil(iso);
  return days !== null && days < 0;
}

export function isExpiringSoon(iso: string): boolean {
  const days = daysUntil(iso);
  if (days === null) return false;
  return days >= 0 && days <= EXPIRY_ALERT_DAYS;
}

export function expiryTone(iso: string): BadgeTone {
  if (isExpired(iso)) return "danger";
  if (isExpiringSoon(iso)) return "warning";
  return "neutral";
}

export function expiryLabel(iso: string): string {
  if (isExpired(iso)) return "Vencido";
  if (isExpiringSoon(iso)) return "Por vencer";
  return "Vigente";
}

export function stockTone(row: ProductStock): BadgeTone {
  if (row.stock <= 0) return "danger";
  if (row.stock <= row.low_stock_threshold) return "warning";
  return "success";
}

export function stockLabel(row: ProductStock): string {
  if (row.stock <= 0) return "Sin stock";
  if (row.stock <= row.low_stock_threshold) return "Bajo mínimo";
  return "Disponible";
}
