/* Sale detail dialog: receipt-style summary of one sale with its payment
   capture, prescription reference, line items and cancellation metadata. */

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { prescriptionsApi } from "@/lib/api";
import type { Sale, SaleItem } from "@/lib/api";
import { Badge, DataTable, Modal } from "@/components/ui";
import type { Column } from "@/components/ui";
import { paymentMethodLabel, shortSaleId } from "@/components/pos/SaleSummary";
import { formatCurrency, formatDateTime, formatNumber } from "@/lib/utils/format";
import styles from "./SaleDetailModal.module.css";

export interface SaleDetailModalProps {
  open: boolean;
  sale: Sale | null;
  onClose(): void;
}

interface DetailItemProps {
  label: string;
  value: ReactNode;
}

function DetailItem({ label, value }: DetailItemProps) {
  return (
    <div className={styles.detailItem}>
      <span className={styles.detailLabel}>{label}</span>
      <span className={styles.detailValue}>{value}</span>
    </div>
  );
}

const ITEM_COLUMNS: Column<SaleItem>[] = [
  {
    key: "medicine_name",
    header: "Medicamento",
    render: (row) => <span className={styles.itemName}>{row.medicine_name}</span>,
  },
  {
    key: "quantity",
    header: "Cantidad",
    align: "right",
    width: "96px",
    render: (row) => <span className={styles.numeric}>{formatNumber(row.quantity)}</span>,
  },
  {
    key: "unit_price",
    header: "Precio unitario",
    align: "right",
    width: "132px",
    render: (row) => <span className={styles.numeric}>{formatCurrency(row.unit_price)}</span>,
  },
  {
    key: "line_total",
    header: "Total",
    align: "right",
    width: "120px",
    render: (row) => <span className={styles.lineTotal}>{formatCurrency(row.line_total)}</span>,
  },
];

export function SaleDetailModal({ open, sale, onClose }: SaleDetailModalProps) {
  const [prescriptionNumber, setPrescriptionNumber] = useState<string | null>(null);

  useEffect(() => {
    const prescriptionId = sale?.prescription_id ?? null;
    if (!open || !prescriptionId) {
      setPrescriptionNumber(null);
      return;
    }

    let cancelled = false;

    prescriptionsApi
      .getById(prescriptionId)
      .then((prescription) => {
        if (!cancelled) setPrescriptionNumber(prescription.number);
      })
      .catch(() => {
        if (!cancelled) setPrescriptionNumber(null);
      });

    return () => {
      cancelled = true;
    };
  }, [open, sale?.prescription_id]);

  const prescriptionReference = sale?.prescription_id
    ? (prescriptionNumber ?? `#${shortSaleId(sale.prescription_id)}`)
    : null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={sale ? `Venta #${shortSaleId(sale.id)}` : "Detalle de la venta"}
      subtitle={sale ? formatDateTime(sale.created_at) : undefined}
      footer={
        sale ? (
          <div className={styles.footer}>
            <div className={styles.footerRow}>
              <span>Subtotal</span>
              <span className={styles.footerValue}>{formatCurrency(sale.subtotal)}</span>
            </div>
            <div className={styles.footerTotal}>
              <span>Total</span>
              <span className={styles.footerTotalValue}>{formatCurrency(sale.total)}</span>
            </div>
          </div>
        ) : undefined
      }
    >
      {sale ? (
        <div className={styles.content}>
          <div className={styles.statusRow}>
            <Badge tone={sale.status === "anulada" ? "danger" : "success"}>
              {sale.status === "anulada" ? "Anulada" : "Completada"}
            </Badge>
            {sale.prescription_id ? <Badge tone="rx">Receta</Badge> : null}
          </div>

          <div className={styles.details}>
            <DetailItem label="Fecha" value={formatDateTime(sale.created_at)} />
            <DetailItem label="Cajero" value={sale.user_name ?? "Sin registrar"} />
            <DetailItem label="Cliente" value={sale.client_name ?? "Consumidor final"} />
            <DetailItem label="Método de pago" value={paymentMethodLabel(sale.payment_method)} />
            <DetailItem
              label="Recibido"
              value={
                sale.amount_received === null || sale.amount_received === undefined
                  ? "—"
                  : formatCurrency(sale.amount_received)
              }
            />
            <DetailItem
              label="Cambio"
              value={
                sale.change_given === null || sale.change_given === undefined
                  ? "—"
                  : formatCurrency(sale.change_given)
              }
            />
            {prescriptionReference ? (
              <DetailItem label="Receta" value={prescriptionReference} />
            ) : null}
          </div>

          <DataTable<SaleItem>
            columns={ITEM_COLUMNS}
            rows={sale.items}
            rowKey={(row) => row.id}
            emptyTitle="Venta sin ítems"
            emptyMessage="Esta venta no tiene líneas registradas."
          />

          {sale.status === "anulada" ? (
            <div className={styles.cancellation}>
              <p className={styles.cancellationTitle}>Venta anulada</p>
              <p className={styles.cancellationMeta}>
                {sale.cancelled_at ? formatDateTime(sale.cancelled_at) : "Sin fecha registrada"}
              </p>
              <p className={styles.cancellationReason}>
                {sale.cancellation_reason ?? "Sin motivo registrado"}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
    </Modal>
  );
}
