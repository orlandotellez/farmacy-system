/* Purchase order detail panel: order facts, timeline, item table with received
   quantities and the gated lifecycle actions in the footer. */

import { Badge, Button, DataTable, DetailList, SlidePanel } from "@/components/ui";
import type { Column, DetailSection } from "@/components/ui";
import type { Purchase, PurchaseItem } from "@/lib/api";
import { formatCurrency, formatDate, formatDateTime, formatNumber } from "@/lib/utils/format";
import {
  approvalBlockedReason,
  canApprove,
  canCancel,
  canReceive,
  cancellationBlockedReason,
  purchaseStatusLabel,
  purchaseStatusTone,
  receptionBlockedReason,
} from "./purchaseStatus";
import styles from "./PurchasePanel.module.css";

export interface PurchasePanelProps {
  open: boolean;
  purchase: Purchase | null;
  onClose(): void;
  onApprove(purchase: Purchase): void;
  onReceive(purchase: Purchase): void;
  onCancel(purchase: Purchase): void;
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

function sumBy(items: PurchaseItem[], pick: (item: PurchaseItem) => number): number {
  return items.reduce((total, item) => total + pick(item), 0);
}

export function PurchasePanel({
  open,
  purchase,
  onClose,
  onApprove,
  onReceive,
  onCancel,
}: PurchasePanelProps) {
  if (!purchase) return null;

  const sections: DetailSection[] = [
    {
      items: [
        { label: "Número", value: purchase.number },
        { label: "Proveedor", value: purchase.supplier_name ?? null },
        {
          label: "Estado",
          value: (
            <Badge tone={purchaseStatusTone(purchase.status)}>
              {purchaseStatusLabel(purchase.status)}
            </Badge>
          ),
        },
        { label: "Total", value: formatCurrency(purchase.total) },
        { label: "Registrada por", value: purchase.user_name ?? null },
        { label: "Notas", value: purchase.notes ?? null },
      ],
    },
    {
      title: "Fechas",
      items: [
        { label: "Creación", value: formatDateTime(purchase.created_at) },
        { label: "Esperada", value: formatDate(purchase.expected_date) },
        { label: "Aprobación", value: formatDateTime(purchase.approved_at) },
        { label: "Recepción", value: formatDateTime(purchase.received_at) },
      ],
    },
  ];

  return (
    <SlidePanel
      open={open}
      onClose={onClose}
      size="lg"
      title={`Orden ${purchase.number}`}
      subtitle="Detalle de la orden de compra y su avance."
      footer={
        <>
          <span
            title={
              canCancel(purchase.status)
                ? "Anular orden"
                : cancellationBlockedReason(purchase.status)
            }
          >
            <Button
              type="button"
              variant="danger"
              disabled={!canCancel(purchase.status)}
              onClick={() => onCancel(purchase)}
            >
              Anular
            </Button>
          </span>
          <span
            title={
              canReceive(purchase.status)
                ? "Recibir orden"
                : receptionBlockedReason(purchase.status)
            }
          >
            <Button
              type="button"
              variant="secondary"
              disabled={!canReceive(purchase.status)}
              onClick={() => onReceive(purchase)}
            >
              Recibir
            </Button>
          </span>
          <span
            title={
              canApprove(purchase.status)
                ? "Aprobar orden"
                : approvalBlockedReason(purchase.status)
            }
          >
            <Button
              type="button"
              variant="primary"
              disabled={!canApprove(purchase.status)}
              onClick={() => onApprove(purchase)}
            >
              Aprobar
            </Button>
          </span>
        </>
      }
    >
      <div className={styles.body}>
        <DetailList sections={sections} />

        <section className={styles.items}>
          <h3 className={styles.sectionTitle}>Artículos</h3>
          <DataTable<PurchaseItem>
            columns={COLUMNS}
            rows={purchase.items}
            rowKey={(row) => row.id}
            emptyTitle="Sin artículos"
            emptyMessage="Esta orden no tiene artículos registrados."
          />
          <dl className={styles.totals}>
            <div className={styles.totalItem}>
              <dt className={styles.totalLabel}>Unidades pedidas</dt>
              <dd className={styles.totalValue}>
                {formatNumber(sumBy(purchase.items, (item) => item.quantity))}
              </dd>
            </div>
            <div className={styles.totalItem}>
              <dt className={styles.totalLabel}>Unidades recibidas</dt>
              <dd className={styles.totalValue}>
                {formatNumber(sumBy(purchase.items, (item) => item.received))}
              </dd>
            </div>
            <div className={styles.totalItem}>
              <dt className={styles.totalLabel}>Total</dt>
              <dd className={styles.totalValue}>{formatCurrency(purchase.total)}</dd>
            </div>
          </dl>
        </section>
      </div>
    </SlidePanel>
  );
}
