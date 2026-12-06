/* Purchase lifecycle vocabulary: backend statuses with their badge tones, and
   the transitions each status allows with the reason an action is unavailable. */

import type { BadgeTone, SelectOption } from "@/components/ui";
import type { PurchaseStatus } from "@/lib/api";

export const PURCHASE_STATUSES: PurchaseStatus[] = [
  "borrador",
  "pendiente",
  "aprobada",
  "recibida",
  "anulada",
];

const STATUS_LABELS: Record<PurchaseStatus, string> = {
  borrador: "Borrador",
  pendiente: "Pendiente",
  aprobada: "Aprobada",
  recibida: "Recibida",
  anulada: "Anulada",
};

const STATUS_TONES: Record<PurchaseStatus, BadgeTone> = {
  borrador: "neutral",
  pendiente: "warning",
  aprobada: "primary",
  recibida: "success",
  anulada: "danger",
};

export const PURCHASE_STATUS_OPTIONS: SelectOption[] = [
  { value: "", label: "Todos" },
  ...PURCHASE_STATUSES.map((status) => ({ value: status, label: STATUS_LABELS[status] })),
];

export function purchaseStatusLabel(status: PurchaseStatus): string {
  return STATUS_LABELS[status];
}

export function purchaseStatusTone(status: PurchaseStatus): BadgeTone {
  return STATUS_TONES[status];
}

export function toPurchaseStatusFilter(value: string): PurchaseStatus | "" {
  return PURCHASE_STATUSES.find((status) => status === value) ?? "";
}

const APPROVABLE: PurchaseStatus[] = ["borrador", "pendiente"];
const RECEIVABLE: PurchaseStatus[] = ["aprobada"];
const CANCELLABLE: PurchaseStatus[] = ["borrador", "pendiente", "aprobada"];

export function canApprove(status: PurchaseStatus): boolean {
  return APPROVABLE.includes(status);
}

export function canReceive(status: PurchaseStatus): boolean {
  return RECEIVABLE.includes(status);
}

export function canCancel(status: PurchaseStatus): boolean {
  return CANCELLABLE.includes(status);
}

export function approvalBlockedReason(status: PurchaseStatus): string {
  if (status === "aprobada") return "La orden ya está aprobada.";
  if (status === "recibida") return "La orden ya fue recibida.";
  if (status === "anulada") return "La orden está anulada.";
  return "La orden se puede aprobar.";
}

export function receptionBlockedReason(status: PurchaseStatus): string {
  if (status === "borrador" || status === "pendiente") {
    return "Aprobá la orden antes de recibirla.";
  }
  if (status === "recibida") return "La orden ya fue recibida por completo.";
  if (status === "anulada") return "La orden está anulada.";
  return "La orden está lista para recibirse.";
}

export function cancellationBlockedReason(status: PurchaseStatus): string {
  if (status === "recibida") return "Una orden recibida no se puede anular.";
  if (status === "anulada") return "La orden ya está anulada.";
  return "La orden se puede anular.";
}
