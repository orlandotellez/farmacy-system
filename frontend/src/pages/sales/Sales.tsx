/* Sales history screen: date range and payment/status filters, range totals
   strip, paginated sale table whose rows open the receipt-style detail panel
   and the reasoned cancellation dialog. */

import { useState } from "react";
import { Ban, Ellipsis, Eye, Receipt } from "lucide-react";
import type { PaymentMethod, Sale, SaleStatus } from "@/lib/api";
import {
  Badge,
  Button,
  DataTable,
  Input,
  PageTitle,
  Pagination,
  Select,
} from "@/components/ui";
import type { Column, SelectOption } from "@/components/ui";
import { CancelSaleDialog } from "@/components/sales/CancelSaleDialog";
import { SalePanel } from "@/components/sales/SalePanel";
import { todayDateInput, useSalesQuery } from "@/components/sales/useSalesQuery";
import {
  ClearFiltersButton,
  FILTER_PANEL_ID,
  FilterBar,
  FilterButton,
  FilterField,
  FilterPanel,
  countActiveFilters,
} from "@/components/filters";
import { PAYMENT_METHOD_OPTIONS, paymentMethodLabel, shortSaleId } from "@/components/pos/SaleSummary";
import { formatCurrency, formatDateTime, formatNumber } from "@/lib/utils/format";
import styles from "./Sales.module.css";

const STATUS_OPTIONS: SelectOption[] = [
  { value: "", label: "Todas" },
  { value: "completada", label: "Completadas" },
  { value: "anulada", label: "Anuladas" },
];

const PAYMENT_FILTER_OPTIONS: SelectOption[] = [
  { value: "", label: "Todos" },
  ...PAYMENT_METHOD_OPTIONS,
];

function toPaymentMethod(value: string): PaymentMethod | undefined {
  const match = PAYMENT_METHOD_OPTIONS.find((option) => option.value === value);
  return match ? (match.value as PaymentMethod) : undefined;
}

function toSaleStatus(value: string): SaleStatus | undefined {
  const match = STATUS_OPTIONS.find((option) => option.value === value);
  return match && match.value.length > 0 ? (match.value as SaleStatus) : undefined;
}

function describeTotal(total: number, revenue: number | null): string {
  const count = total === 1 ? "1 venta registrada" : `${formatNumber(total)} ventas registradas`;
  return revenue === null ? count : `${count} · ${formatCurrency(revenue)} en el rango`;
}

interface StatCardProps {
  label: string;
  value: string;
}

function StatCard({ label, value }: StatCardProps) {
  return (
    <article className={styles.stat}>
      <span className={styles.statLabel}>{label}</span>
      <span className={styles.statValue}>{value}</span>
    </article>
  );
}

export function Sales() {
  const {
    items,
    loading,
    error,
    page,
    limit,
    total,
    totalPages,
    from,
    to,
    paymentMethod,
    status,
    report,
    reportLoading,
    reportError,
    setFrom,
    setTo,
    setPaymentMethod,
    setStatus,
    setPage,
    resetFilters,
    refresh,
  } = useSalesQuery();

  const [panelSale, setPanelSale] = useState<Sale | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Sale | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const defaultRange = todayDateInput();
  const activeFilters = countActiveFilters(
    from !== defaultRange || to !== defaultRange,
    paymentMethod !== undefined,
    status !== undefined,
  );

  function cancelFromPanel(sale: Sale) {
    setPanelSale(null);
    setCancelTarget(sale);
  }

  const columns: Column<Sale>[] = [
    {
      key: "id",
      header: "Venta",
      width: "120px",
      render: (row) => <span className={styles.saleId}>#{shortSaleId(row.id)}</span>,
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
      key: "payment_method",
      header: "Método",
      width: "160px",
      render: (row) => paymentMethodLabel(row.payment_method),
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
        <Badge tone={row.status === "anulada" ? "danger" : "success"}>
          {row.status === "anulada" ? "Anulada" : "Completada"}
        </Badge>
      ),
    },
    {
      key: "created_at",
      header: "Fecha",
      width: "160px",
      render: (row) => (
        <span className={styles.dateTime}>{formatDateTime(row.created_at)}</span>
      ),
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
            aria-label={`Ver detalle de la venta ${shortSaleId(row.id)}`}
            onClick={(event) => {
              event.stopPropagation();
              setPanelSale(row);
            }}
          >
            <Eye size={16} aria-hidden="true" />
          </Button>
          {row.status === "anulada" ? null : (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Anular la venta ${shortSaleId(row.id)}`}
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

  const rangeReady = from.length > 0 && to.length > 0 && from <= to;

  return (
    <>
      <PageTitle
        eyebrow="Ventas"
        title="Ventas"
        subtitle={describeTotal(total, report ? report.total_revenue : null)}
      />

      <FilterBar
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
        <FilterField label="Desde" htmlFor="sales-filter-from" minWidth="176px">
          <Input
            id="sales-filter-from"
            size="compact"
            type="date"
            value={from}
            max={to.length > 0 ? to : undefined}
            onChange={(event) => setFrom(event.target.value)}
          />
        </FilterField>
        <FilterField label="Hasta" htmlFor="sales-filter-to" minWidth="176px">
          <Input
            id="sales-filter-to"
            size="compact"
            type="date"
            value={to}
            min={from.length > 0 ? from : undefined}
            onChange={(event) => setTo(event.target.value)}
          />
        </FilterField>
        <FilterField label="Método de pago" htmlFor="sales-filter-payment" minWidth="190px">
          <Select
            id="sales-filter-payment"
            size="compact"
            options={PAYMENT_FILTER_OPTIONS}
            value={paymentMethod ?? ""}
            onChange={(value) => setPaymentMethod(toPaymentMethod(value))}
          />
        </FilterField>
        <FilterField label="Estado" htmlFor="sales-filter-status" minWidth="170px">
          <Select
            id="sales-filter-status"
            size="compact"
            options={STATUS_OPTIONS}
            value={status ?? ""}
            onChange={(value) => setStatus(toSaleStatus(value))}
          />
        </FilterField>
      </FilterPanel>

      {rangeReady ? (
        <section className={styles.stats} aria-label="Resumen del rango">
          {reportError ? (
            <p className={styles.statsError} role="alert">
              {reportError}
            </p>
          ) : (
            <>
              <StatCard
                label="Ventas"
                value={report ? formatNumber(report.total_sales) : "—"}
              />
              <StatCard
                label="Ingresos"
                value={report ? formatCurrency(report.total_revenue) : "—"}
              />
              <StatCard
                label="Ticket promedio"
                value={report ? formatCurrency(report.average_ticket) : "—"}
              />
            </>
          )}
          {reportLoading ? (
            <span className={styles.statsLoading} aria-live="polite">
              <Ellipsis size={14} aria-hidden="true" />
              Calculando resumen…
            </span>
          ) : null}
        </section>
      ) : null}

      <DataTable<Sale>
        columns={columns}
        rows={items}
        rowKey={(row) => row.id}
        loading={loading}
        error={error ?? undefined}
        onRetry={refresh}
        onRowClick={setPanelSale}
        emptyIcon={Receipt}
        emptyTitle="Sin ventas en el rango"
        emptyMessage="No hay ventas que coincidan con los filtros. Ajustá las fechas, el método de pago o el estado, o registrá una venta desde el punto de venta."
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

      <SalePanel sale={panelSale} onClose={() => setPanelSale(null)} onCancel={cancelFromPanel} />

      <CancelSaleDialog
        open={cancelTarget !== null}
        sale={cancelTarget}
        onClose={() => setCancelTarget(null)}
        onCancelled={refresh}
      />
    </>
  );
}
