/* Batch detail panel: lot identity, medicine, expiry state, quantity and cost. */

import { Badge, DetailList, SlidePanel } from "@/components/ui";
import type { DetailSection } from "@/components/ui";
import type { Batch } from "@/lib/api";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils/format";
import { expiryLabel, expiryTone } from "./inventoryOptions";
import styles from "./BatchPanel.module.css";

export interface BatchPanelProps {
  open: boolean;
  batch: Batch | null;
  onClose(): void;
}

export function BatchPanel({ open, batch, onClose }: BatchPanelProps) {
  if (!batch) return null;

  const sections: DetailSection[] = [
    {
      items: [
        { label: "Lote", value: batch.batch_number },
        { label: "Medicamento", value: batch.medicine_name ?? null },
        {
          label: "Vencimiento",
          value: (
            <span className={styles.expiry}>
              <Badge tone={expiryTone(batch.expiry_date)}>{expiryLabel(batch.expiry_date)}</Badge>
              <span>{formatDate(batch.expiry_date)}</span>
            </span>
          ),
        },
        { label: "Cantidad", value: formatNumber(batch.quantity) },
        {
          label: "Costo unitario",
          value:
            batch.unit_cost === null || batch.unit_cost === undefined
              ? null
              : formatCurrency(batch.unit_cost),
        },
        { label: "Notas", value: batch.notes ?? null },
      ],
    },
  ];

  return (
    <SlidePanel
      open={open}
      onClose={onClose}
      size="md"
      title={`Lote ${batch.batch_number}`}
      subtitle={batch.medicine_name ?? "Sin medicamento asignado"}
    >
      <DetailList sections={sections} />
    </SlidePanel>
  );
}
