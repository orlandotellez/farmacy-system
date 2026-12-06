/* Invoice detail dialog: read-only comprobante with issue and cancellation
   metadata, the client block and the totals of the invoiced sale. */

import { Badge, Modal } from "@/components/ui";
import type { Invoice } from "@/lib/api";
import { invoiceStatusLabel, invoiceStatusTone, invoiceTypeLabel } from "@/components/invoices/invoiceLabels";
import { shortSaleId } from "@/components/pos/SaleSummary";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils/format";
import styles from "./InvoiceDetailModal.module.css";

export interface InvoiceDetailModalProps {
  open: boolean;
  invoice: Invoice | null;
  onClose(): void;
}

export function InvoiceDetailModal({ open, invoice, onClose }: InvoiceDetailModalProps) {
  const clientLines = invoice
    ? [
        ["Nombre", invoice.client_name],
        ["Documento", invoice.client_document],
        ["Dirección", invoice.client_address],
        ["Teléfono", invoice.client_phone],
        ["Correo", invoice.client_email],
      ].filter((entry): entry is [string, string] => {
        const value = entry[1];
        return typeof value === "string" && value.length > 0;
      })
    : [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={invoice ? `Factura ${invoice.number}` : "Detalle de la factura"}
      subtitle={invoice ? `${invoiceTypeLabel(invoice.invoice_type)} · ${formatDate(invoice.created_at)}` : undefined}
      footer={
        invoice ? (
          <div className={styles.footer}>
            <div className={styles.footerRow}>
              <span>Subtotal</span>
              <span className={styles.footerValue}>{formatCurrency(invoice.subtotal)}</span>
            </div>
            <div className={styles.footerTotal}>
              <span>Total</span>
              <span className={styles.footerTotalValue}>{formatCurrency(invoice.total)}</span>
            </div>
          </div>
        ) : undefined
      }
    >
      {invoice ? (
        <div className={styles.content}>
          <div className={styles.statusRow}>
            <Badge tone={invoiceStatusTone(invoice.status)}>{invoiceStatusLabel(invoice.status)}</Badge>
            <Badge tone="neutral">{invoiceTypeLabel(invoice.invoice_type)}</Badge>
          </div>

          <section className={styles.block}>
            <h3 className={styles.blockTitle}>Emisión</h3>
            <dl className={styles.details}>
              <div className={styles.detailItem}>
                <dt className={styles.detailLabel}>Emitida</dt>
                <dd className={styles.detailValue}>{formatDateTime(invoice.created_at)}</dd>
              </div>
              <div className={styles.detailItem}>
                <dt className={styles.detailLabel}>Venta</dt>
                <dd className={styles.detailValue}>#{shortSaleId(invoice.sale_id)}</dd>
              </div>
              <div className={styles.detailItem}>
                <dt className={styles.detailLabel}>Estado</dt>
                <dd className={styles.detailValue}>{invoiceStatusLabel(invoice.status)}</dd>
              </div>
              {invoice.status === "anulada" ? (
                <div className={styles.detailItem}>
                  <dt className={styles.detailLabel}>Anulada</dt>
                  <dd className={styles.detailValue}>
                    {invoice.cancelled_at ? formatDateTime(invoice.cancelled_at) : "Sin fecha registrada"}
                  </dd>
                </div>
              ) : null}
            </dl>
          </section>

          <section className={styles.block}>
            <h3 className={styles.blockTitle}>Cliente</h3>
            {clientLines.length > 0 ? (
              <dl className={styles.details}>
                {clientLines.map(([label, value]) => (
                  <div className={styles.detailItem} key={label}>
                    <dt className={styles.detailLabel}>{label}</dt>
                    <dd className={styles.detailValue}>{value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className={styles.placeholder}>Consumidor final, sin datos del cliente.</p>
            )}
          </section>
        </div>
      ) : null}
    </Modal>
  );
}
