/* Invoices screen: search and status filters, paginated comprobante table whose
   rows open the detail panel, the issuance dialog and the reasoned
   cancellation. */

import { useState } from "react";
import { Ban, Eye, FileText, Plus } from "lucide-react";
import type { Invoice, InvoiceStatus } from "@/lib/api";
import {
  Badge,
  Button,
  DataTable,
  PageTitle,
  Pagination,
  Select,
} from "@/components/ui";
import type { Column, SelectOption } from "@/components/ui";
import {
  ClearFiltersButton,
  FILTER_PANEL_ID,
  FilterBar,
  FilterButton,
  FilterField,
  FilterPanel,
  SearchField,
  countActiveFilters,
} from "@/components/filters";
import { CancelInvoiceDialog } from "@/components/invoices/CancelInvoiceDialog";
import { InvoicePanel } from "@/components/invoices/InvoicePanel";
import { InvoiceModal } from "@/components/invoices/InvoiceModal";
import {
  invoiceStatusLabel,
  invoiceStatusTone,
  invoiceTypeLabel,
} from "@/components/invoices/invoiceLabels";
import { useInvoicesQuery } from "@/components/invoices/useInvoicesQuery";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils/format";
import styles from "./Invoices.module.css";

const STATUS_OPTIONS: SelectOption[] = [
  { value: "", label: "Todas" },
  { value: "emitida", label: "Emitidas" },
  { value: "anulada", label: "Anuladas" },
];

function toInvoiceStatus(value: string): InvoiceStatus | undefined {
  if (value === "emitida") return "emitida";
  if (value === "anulada") return "anulada";
  return undefined;
}

function describeTotal(total: number): string {
  return total === 1 ? "1 factura emitida" : `${formatNumber(total)} facturas emitidas`;
}

export function Invoices() {
  const {
    items,
    loading,
    error,
    page,
    limit,
    total,
    totalPages,
    search,
    status,
    setSearch,
    setStatus,
    setPage,
    resetFilters,
    refresh,
  } = useInvoicesQuery();

  const [createOpen, setCreateOpen] = useState(false);
  const [panelInvoice, setPanelInvoice] = useState<Invoice | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Invoice | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeFilters = countActiveFilters(status !== undefined);

  function cancelFromPanel(invoice: Invoice) {
    setPanelInvoice(null);
    setCancelTarget(invoice);
  }

  const columns: Column<Invoice>[] = [
    {
      key: "number",
      header: "Número",
      width: "168px",
      render: (row) => <span className={styles.number}>{row.number}</span>,
    },
    {
      key: "invoice_type",
      header: "Tipo",
      width: "140px",
      render: (row) => <Badge tone="neutral">{invoiceTypeLabel(row.invoice_type)}</Badge>,
    },
    {
      key: "client_name",
      header: "Cliente",
      render: (row) =>
        row.client_name ? (
          <span className={styles.clientName}>{row.client_name}</span>
        ) : (
          <span className={styles.mutedValue}>Consumidor final</span>
        ),
    },
    {
      key: "total",
      header: "Total",
      align: "right",
      width: "128px",
      render: (row) => <span className={styles.amount}>{formatCurrency(row.total)}</span>,
    },
    {
      key: "status",
      header: "Estado",
      width: "128px",
      render: (row) => (
        <Badge tone={invoiceStatusTone(row.status)}>{invoiceStatusLabel(row.status)}</Badge>
      ),
    },
    {
      key: "created_at",
      header: "Emitida",
      width: "128px",
      render: (row) => <span className={styles.date}>{formatDate(row.created_at)}</span>,
    },
    {
      key: "actions",
      header: "Acciones",
      align: "right",
      width: "108px",
      render: (row) => (
        <span className={styles.actions}>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Ver la factura ${row.number}`}
            onClick={(event) => {
              event.stopPropagation();
              setPanelInvoice(row);
            }}
          >
            <Eye size={16} aria-hidden="true" />
          </Button>
          {row.status === "anulada" ? null : (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Anular la factura ${row.number}`}
              onClick={(event) => {
                event.stopPropagation();
                setCancelTarget(row);
              }}
            >
              <Ban size={16} className={styles.cancelIcon} aria-hidden="true" />
            </Button>
          )}
        </span>
      ),
    },
  ];

  return (
    <>
      <PageTitle
        eyebrow="Ventas"
        title="Facturas"
        subtitle={describeTotal(total)}
        actions={
          <Button type="button" variant="primary" icon={Plus} onClick={() => setCreateOpen(true)}>
            Emitir factura
          </Button>
        }
      />

      <FilterBar
        search={
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Número, nombre o documento del cliente…"
            label="Buscar factura"
          />
        }
        actions={
          <>
            <FilterButton
              open={filtersOpen}
              count={activeFilters}
              onToggle={() => setFiltersOpen((open) => !open)}
            />
            {activeFilters > 0 ? <ClearFiltersButton onClick={resetFilters} /> : null}
          </>
        }
      />

      <FilterPanel open={filtersOpen} id={FILTER_PANEL_ID}>
        <FilterField label="Estado" htmlFor="invoices-filter-status" minWidth="180px">
          <Select
            id="invoices-filter-status"
            size="compact"
            options={STATUS_OPTIONS}
            value={status ?? ""}
            onChange={(value) => setStatus(toInvoiceStatus(value))}
          />
        </FilterField>
      </FilterPanel>

      <DataTable<Invoice>
        columns={columns}
        rows={items}
        rowKey={(row) => row.id}
        loading={loading}
        error={error ?? undefined}
        onRetry={refresh}
        onRowClick={setPanelInvoice}
        emptyIcon={FileText}
        emptyTitle="Sin facturas"
        emptyMessage="No hay comprobantes que coincidan con los filtros. Emití una factura desde una venta completada con «Emitir factura»."
        footer={
          <div className={styles.paginationSlot}>
            <Pagination
              page={page}
              totalPages={totalPages}
              total={total}
              limit={limit}
              onPageChange={setPage}
            />
          </div>
        }
      />

      <InvoiceModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={refresh}
      />

      <InvoicePanel
        invoice={panelInvoice}
        onClose={() => setPanelInvoice(null)}
        onCancel={cancelFromPanel}
      />

      <CancelInvoiceDialog
        open={cancelTarget !== null}
        invoice={cancelTarget}
        onClose={() => setCancelTarget(null)}
        onCancelled={refresh}
      />
    </>
  );
}
