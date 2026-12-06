/* Invoice detail panel: read-only comprobante with issuance, client and totals
   blocks plus the reasoned cancellation action. */

import { Ban } from "lucide-react";
import type { Invoice } from "@/lib/api";
import { Badge, Button, DetailList, SlidePanel } from "@/components/ui";
import type { DetailSection } from "@/components/ui";
import { invoiceStatusLabel, invoiceStatusTone, invoiceTypeLabel } from "@/components/invoices/invoiceLabels";
import { shortSaleId } from "@/components/pos/SaleSummary";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/utils/format";
import styles from "./InvoicePanel.module.css";

export interface InvoicePanelProps {
  invoice: Invoice | null;
  onClose(): void;
  onCancel(invoice: Invoice): void;
}

function sectionsFor(invoice: Invoice): DetailSection[] {
  const issuance = [
    { label: "Emitida", value: formatDateTime(invoice.created_at) },
    { label: "Venta", value: `#${shortSaleId(invoice.sale_id)}` },
    { label: "Tipo", value: invoiceTypeLabel(invoice.invoice_type) },
    { label: "Estado", value: invoiceStatusLabel(invoice.status) },
  ];

  if (invoice.status === "anulada") {
    issuance.push({
      label: "Anulada",
      value: invoice.cancelled_at ? formatDateTime(invoice.cancelled_at) : "Sin fecha registrada",
    });
  }

  const sections: DetailSection[] = [{ title: "Emisión", items: issuance }];

  const client = [
    { label: "Nombre", value: invoice.client_name ?? "" },
    { label: "Documento", value: invoice.client_document ?? "" },
    { label: "Dirección", value: invoice.client_address ?? "" },
    { label: "Teléfono", value: invoice.client_phone ?? "" },
    { label: "Correo", value: invoice.client_email ?? "" },
  ];

  const hasClientData = client.some((item) => item.value.length > 0);

  sections.push(
    hasClientData
      ? { title: "Cliente", items: client }
      : { title: "Cliente", items: [{ label: "Cliente", value: "Consumidor final" }] },
  );

  return sections;
}

export function InvoicePanel({ invoice, onClose, onCancel }: InvoicePanelProps) {
  if (!invoice) return null;

  return (
    <SlidePanel
      open
      onClose={onClose}
      size="md"
      title={`Factura ${invoice.number}`}
      subtitle={`${invoiceTypeLabel(invoice.invoice_type)} · ${formatDate(invoice.created_at)}`}
      footer={
        invoice.status === "anulada" ? null : (
          <Button type="button" variant="danger" icon={Ban} onClick={() => onCancel(invoice)}>
            Anular
          </Button>
        )
      }
    >
      <div className={styles.statusRow}>
        <Badge tone={invoiceStatusTone(invoice.status)}>{invoiceStatusLabel(invoice.status)}</Badge>
        <Badge tone="neutral">{invoiceTypeLabel(invoice.invoice_type)}</Badge>
      </div>

      <DetailList sections={sectionsFor(invoice)} />

      <div className={styles.totals}>
        <div className={styles.totalsRow}>
          <span>Subtotal</span>
          <span className={styles.totalsValue}>{formatCurrency(invoice.subtotal)}</span>
        </div>
        <div className={styles.totalsTotal}>
          <span>Total</span>
          <span className={styles.totalsTotalValue}>{formatCurrency(invoice.total)}</span>
        </div>
      </div>
    </SlidePanel>
  );
}
