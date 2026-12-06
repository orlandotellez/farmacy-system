/* Printer vocabulary shared by the printers panel and the printer detail panel. */

import type { BadgeTone } from "@/components/ui";
import type { Printer, PrinterConnection, PrinterProfile, PrinterRole, PrinterStatus } from "@/lib/api";

export const CONNECTION_LABELS: Record<PrinterConnection, string> = {
  net: "Red",
  usb: "USB",
  bluetooth: "Bluetooth",
};

export const PROFILE_LABELS: Record<PrinterProfile, string> = {
  escpos: "ESC/POS",
  star_line: "Star Line",
};

export const STATUS_LABELS: Record<PrinterStatus, string> = {
  online: "En línea",
  offline: "Sin conexión",
  error: "Error",
  out_of_paper: "Sin papel",
  unknown: "Desconocido",
};

export const STATUS_TONES: Record<PrinterStatus, BadgeTone> = {
  online: "success",
  offline: "neutral",
  error: "danger",
  out_of_paper: "danger",
  unknown: "neutral",
};

export const PRINT_ROLE_LABELS: Record<PrinterRole, string> = {
  receipt: "Recibo",
  kitchen: "Comanda",
  both: "Recibo y comanda",
};

export function describePrinterAddress(printer: Printer): string {
  return printer.port === null ? printer.address : `${printer.address}:${printer.port}`;
}
