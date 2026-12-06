/* Invoice presentation helpers: labels and badge tones for the comprobante
   types and statuses shared by the list and the detail dialog. */

import type { InvoiceStatus, InvoiceType } from "@/lib/api";
import type { BadgeTone } from "@/components/ui";

const TYPE_LABELS: Record<InvoiceType, string> = {
  ticket: "Ticket",
  simplificada: "Simplificada",
  fiscal: "Fiscal",
};

const STATUS_LABELS: Record<InvoiceStatus, string> = {
  emitida: "Emitida",
  anulada: "Anulada",
};

const STATUS_TONES: Record<InvoiceStatus, BadgeTone> = {
  emitida: "success",
  anulada: "danger",
};

export function invoiceTypeLabel(type: InvoiceType): string {
  return TYPE_LABELS[type];
}

export function invoiceStatusLabel(status: InvoiceStatus): string {
  return STATUS_LABELS[status];
}

export function invoiceStatusTone(status: InvoiceStatus): BadgeTone {
  return STATUS_TONES[status];
}
