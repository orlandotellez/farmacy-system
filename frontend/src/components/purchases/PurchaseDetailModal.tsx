/* Read-only purchase order dialog: header facts, ordered items and the lifecycle
   timestamps registered by the backend. */

import { Badge, DataTable, Modal } from "@/components/ui";
import type { Column } from "@/components/ui";
import type { Purchase, PurchaseItem } from "@/lib/api";
import { formatCurrency, formatDate, formatDateTime, formatNumber } from "@/lib/utils/format";
import { purchaseStatusLabel, purchaseStatusTone } from "./purchaseStatus";
import styles from "./PurchaseDetailModal.module.css";

export interface PurchaseDetailModalProps {
  open: boolean;
  purchase: Purchase | null;
  onClose(): void;
}

const COLUMNS: Column<PurchaseItem>[] = [
  {
    key: "medicine_name",
    header: "Medicamento",
    render: (row) => <span className={styles.medicineName}>{row.medicine_name}</span>,
  },
  {
    key: "quantity",
    header: "Pedido",
    align: "right",
    render: (row) => <span className={styles.numeric}>{formatNumber(row.quantity)}</span>,
  },
  {
    key: "received",
    header: "Recibido",
    align: "right",
    render: (row) => <span className={styles.numeric}>{formatNumber(row.received)}</span>,
  },
  {
    key: "unit_cost",
    header: "Costo",
    align: "right",
    render: (row) => <span className={styles.numeric}>{formatCurrency(row.unit_cost)}</span>,
  },
  {
    key: "line_total",
    header: "Subtotal",
    align: "right",
    render: (row) => <span className={styles.numeric}>{formatCurrency(row.line_total)}</span>,
  },
];

export function PurchaseDetailModal({ open, purchase, onClose }: PurchaseDetailModalProps) {
  if (!purchase) return null;

  const timeline = [
    { label: "Creada", value: purchase.created_at },
    { label: "Aprobada", value: purchase.approved_at },
    { label: "Recibida", value: purchase.received_at },
  ].filter((step): step is { label: string; value: string } => Boolean(step.value));

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={`Orden ${purchase.number}`}
      subtitle="Detalle de la orden de compra y su avance."
    >
      <div className={styles.summary}>
        <div className={styles.fact}>
          <span className={styles.factLabel}>Estado</span>
          <Badge tone={purchaseStatusTone(purchase.status)}>
            {purchaseStatusLabel(purchase.status)}
          </Badge>
        </div>
        <div className={styles.fact}>
          <span className={styles.factLabel}>Proveedor</span>
          <span className={styles.factValue}>{purchase.supplier_name ?? "Sin proveedor"}</span>
        </div>
        <div className={styles.fact}>
          <span className={styles.factLabel}>Total</span>
          <span className={styles.factValue}>{formatCurrency(purchase.total)}</span>
        </div>
        <div className={styles.fact}>
          <span className={styles.factLabel}>Fecha esperada</span>
          <span className={styles.factValue}>{formatDate(purchase.expected_date)}</span>
        </div>
        <div className={styles.fact}>
          <span className={styles.factLabel}>Registrada por</span>
          <span className={styles.factValue}>{purchase.user_name ?? "—"}</span>
        </div>
        <div className={styles.fact}>
          <span className={styles.factLabel}>Líneas</span>
          <span className={styles.factValue}>{formatNumber(purchase.items.length)}</span>
        </div>
      </div>

      {purchase.notes ? <p className={styles.notes}>{purchase.notes}</p> : null}

      <DataTable<PurchaseItem>
        columns={COLUMNS}
        rows={purchase.items}
        rowKey={(row) => row.id}
        emptyTitle="Sin artículos"
        emptyMessage="Esta orden no tiene artículos registrados."
      />

      <section className={styles.timeline}>
        <h3 className={styles.timelineTitle}>Historial</h3>
        <ol className={styles.timelineList}>
          {timeline.map((step) => (
            <li key={step.label} className={styles.timelineItem}>
              <span className={styles.timelineDot} aria-hidden="true" />
              <span className={styles.timelineLabel}>{step.label}</span>
              <span className={styles.timelineValue}>{formatDateTime(step.value)}</span>
            </li>
          ))}
        </ol>
      </section>
    </Modal>
  );
}
