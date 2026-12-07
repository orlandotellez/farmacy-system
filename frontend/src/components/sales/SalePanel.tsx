/* Sale detail panel: receipt-style summary of one sale with payment capture,
   the line items, totals and the cancellation action. */

import { useEffect, useState } from "react";
import { Ban } from "lucide-react";
import { prescriptionsApi } from "@/lib/api";
import type { Sale, SaleItem } from "@/lib/api";
import { Badge, Button, DataTable, DetailList, SlidePanel } from "@/components/ui";
import type { Column, DetailSection } from "@/components/ui";
import { paymentMethodLabel, shortSaleId } from "@/components/pos/SaleSummary";
import { formatCurrency, formatDateTime, formatNumber } from "@/lib/utils/format";
import styles from "./SalePanel.module.css";

export interface SalePanelProps {
  sale: Sale | null;
  onClose(): void;
  onCancel(sale: Sale): void;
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

function sectionsFor(sale: Sale, prescriptionReference: string | null): DetailSection[] {
  const items = [
    { label: "Fecha", value: formatDateTime(sale.created_at) },
    { label: "Cajero", value: sale.user_name ?? "Sin registrar" },
    { label: "Cliente", value: sale.client_name ?? "Consumidor final" },
    { label: "Método de pago", value: paymentMethodLabel(sale.payment_method) },
    {
      label: "Recibido",
      value:
        sale.amount_received === null || sale.amount_received === undefined
          ? ""
          : formatCurrency(sale.amount_received),
    },
    {
      label: "Cambio",
      value:
        sale.change_given === null || sale.change_given === undefined
          ? ""
          : formatCurrency(sale.change_given),
    },
  ];

  if (prescriptionReference) items.push({ label: "Receta", value: prescriptionReference });

  return [{ title: "Venta", items }];
}

export function SalePanel({ sale, onClose, onCancel }: SalePanelProps) {
  const [prescriptionNumber, setPrescriptionNumber] = useState<string | null>(null);

  useEffect(() => {
    const prescriptionId = sale?.prescription_id ?? null;
    if (!prescriptionId) {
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
  }, [sale?.prescription_id]);

  if (!sale) return null;

  const prescriptionReference = sale.prescription_id
    ? (prescriptionNumber ?? `#${shortSaleId(sale.prescription_id)}`)
    : null;

  return (
    <SlidePanel
      open
      onClose={onClose}
      size="lg"
      title={`Venta #${shortSaleId(sale.id)}`}
      subtitle={formatDateTime(sale.created_at)}
      footer={
        sale.status === "anulada" ? null : (
          <Button type="button" variant="danger" icon={Ban} onClick={() => onCancel(sale)}>
            Anular
          </Button>
        )
      }
    >
      <div className={styles.statusRow}>
        <Badge tone={sale.status === "anulada" ? "danger" : "success"}>
          {sale.status === "anulada" ? "Anulada" : "Completada"}
        </Badge>
        {sale.prescription_id ? <Badge tone="rx">Receta</Badge> : null}
      </div>

      <DetailList sections={sectionsFor(sale, prescriptionReference)} />

      <section className={styles.items} aria-labelledby="sale-panel-items">
        <h3 className={styles.itemsTitle} id="sale-panel-items">
          Detalle de la venta
        </h3>
        <DataTable<SaleItem>
          columns={ITEM_COLUMNS}
          rows={sale.items}
          rowKey={(row) => row.id}
          emptyTitle="Venta sin ítems"
          emptyMessage="Esta venta no tiene líneas registradas."
        />
      </section>

      <div className={styles.totals}>
        <div className={styles.totalsRow}>
          <span>Subtotal</span>
          <span className={styles.totalsValue}>{formatCurrency(sale.subtotal)}</span>
        </div>
        <div className={styles.totalsTotal}>
          <span>Total</span>
          <span className={styles.totalsTotalValue}>{formatCurrency(sale.total)}</span>
        </div>
      </div>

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
    </SlidePanel>
  );
}
