/* Printer detail panel: connection, profile, paper, role and status facts with the
   test and edit actions in the footer. */

import { Badge, Button, DetailList, SlidePanel } from "@/components/ui";
import type { DetailSection } from "@/components/ui";
import type { Printer } from "@/lib/api";
import {
  CONNECTION_LABELS,
  PRINT_ROLE_LABELS,
  PROFILE_LABELS,
  STATUS_LABELS,
  STATUS_TONES,
  describePrinterAddress,
} from "./printerOptions";
import styles from "./PrinterPanel.module.css";

export interface PrinterPanelProps {
  open: boolean;
  printer: Printer | null;
  testing: boolean;
  onClose(): void;
  onTest(printer: Printer): void;
  onEdit(printer: Printer): void;
}

function describeFlag(value: boolean): string {
  return value ? "Sí" : "No";
}

export function PrinterPanel({ open, printer, testing, onClose, onTest, onEdit }: PrinterPanelProps) {
  if (!printer) return null;

  const sections: DetailSection[] = [
    {
      items: [
        { label: "Nombre", value: printer.name },
        {
          label: "Conexión",
          value: (
            <span className={styles.connection}>
              <Badge tone="neutral">{CONNECTION_LABELS[printer.connection_type]}</Badge>
              <span className={styles.address}>{describePrinterAddress(printer)}</span>
            </span>
          ),
        },
        { label: "Perfil", value: PROFILE_LABELS[printer.profile] },
        { label: "Codepage", value: printer.codepage },
        { label: "Ancho de papel", value: `${printer.paper_width} mm` },
        { label: "Copias", value: String(printer.default_copies) },
        { label: "Rol", value: PRINT_ROLE_LABELS[printer.role] },
        {
          label: "Estado",
          value: <Badge tone={STATUS_TONES[printer.last_status]}>{STATUS_LABELS[printer.last_status]}</Badge>,
        },
        {
          label: "Predeterminada",
          value: printer.is_default ? <Badge tone="primary">Predeterminada</Badge> : null,
        },
        { label: "Auto-corte", value: describeFlag(printer.auto_cut) },
        { label: "Cajón", value: describeFlag(printer.open_cash_drawer) },
      ],
    },
  ];

  return (
    <SlidePanel
      open={open}
      onClose={onClose}
      size="md"
      title={printer.name}
      subtitle={describePrinterAddress(printer)}
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            loading={testing}
            onClick={() => onTest(printer)}
          >
            Probar
          </Button>
          <Button type="button" variant="primary" onClick={() => onEdit(printer)}>
            Editar
          </Button>
        </>
      }
    >
      <DetailList sections={sections} />
    </SlidePanel>
  );
}
