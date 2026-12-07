/* Read-only history of one store, archived or live: the totals of that branch for the chosen
   period and its paginated sales with the receipt-style detail of one sale, loaded from the
   endpoints that take the store explicitly and shown in a slide-over that never writes. */

import { useEffect, useState } from "react";
import { ArrowLeft, Package, Receipt } from "lucide-react";
import { businessApi } from "@/lib/api";
import type { ConsolidatedStoreReport, Paginated, Sale, SaleItem } from "@/lib/api";
import {
  Badge,
  Button,
  DataTable,
  DetailList,
  ErrorState,
  Pagination,
  Skeleton,
  SlidePanel,
} from "@/components/ui";
import type { Column, DetailSection } from "@/components/ui";
import { paymentMethodLabel, shortSaleId } from "@/components/pos/SaleSummary";
import { cx } from "@/lib/utils/cx";
import { formatCurrency, formatDateTime, formatNumber } from "@/lib/utils/format";
import styles from "./ArchivedStoreHistory.module.css";

const PAGE_LIMIT = 10;
const ARCHIVED_NOTE =
  "Vista de solo lectura: esta sucursal está archivada, así que acá solo se consultan sus datos.";
const LIVE_NOTE =
  "Vista de solo lectura del historial: acá no se vende ni se edita, solo se consultan los datos.";
const TOTALS_ERROR = "No se pudieron cargar los totales de la sucursal.";
const SALES_ERROR = "No se pudieron cargar las ventas.";
const DETAIL_ERROR = "No se pudo cargar el detalle de la venta.";

const INITIAL_META: Paginated<Sale>["meta"] = {
  page: 1,
  limit: PAGE_LIMIT,
  total: 0,
  totalPages: 1,
};

const SALE_COLUMNS: Column<Sale>[] = [
  {
    key: "id",
    header: "Venta",
    width: "110px",
    render: (row) => <span className={styles.saleId}>#{shortSaleId(row.id)}</span>,
  },
  {
    key: "client_name",
    header: "Cliente",
    render: (row) =>
      row.client_name ? (
        <span className={styles.clientName}>{row.client_name}</span>
      ) : (
        <span className={styles.muted}>Consumidor final</span>
      ),
  },
  {
    key: "payment_method",
    header: "Método",
    width: "130px",
    render: (row) => <span className={styles.muted}>{paymentMethodLabel(row.payment_method)}</span>,
  },
  {
    key: "total",
    header: "Total",
    align: "right",
    width: "120px",
    render: (row) => <span className={styles.amount}>{formatCurrency(row.total)}</span>,
  },
  {
    key: "created_at",
    header: "Fecha",
    width: "150px",
    render: (row) => <span className={styles.muted}>{formatDateTime(row.created_at)}</span>,
  },
];

const ITEM_COLUMNS: Column<SaleItem>[] = [
  {
    key: "medicine_name",
    header: "Medicamento",
    render: (row) => <span className={styles.clientName}>{row.medicine_name}</span>,
  },
  {
    key: "quantity",
    header: "Cantidad",
    align: "right",
    width: "92px",
    render: (row) => <span className={styles.muted}>{formatNumber(row.quantity)}</span>,
  },
  {
    key: "unit_price",
    header: "Precio unitario",
    align: "right",
    width: "128px",
    render: (row) => <span className={styles.muted}>{formatCurrency(row.unit_price)}</span>,
  },
  {
    key: "line_total",
    header: "Total",
    align: "right",
    width: "112px",
    render: (row) => <span className={styles.amount}>{formatCurrency(row.line_total)}</span>,
  },
];

export interface ArchivedStoreHistoryProps {
  storeId: string;
  storeName: string;
  onClose(): void;
  isArchived?: boolean;
  isPrimary?: boolean;
  from?: string;
  to?: string;
}

function amount(value: number | null | undefined): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function saleSections(sale: Sale): DetailSection[] {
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

  return [{ title: "Venta", items }];
}

export function ArchivedStoreHistory({
  storeId,
  storeName,
  onClose,
  isArchived = true,
  isPrimary = false,
  from,
  to,
}: ArchivedStoreHistoryProps) {
  const [totals, setTotals] = useState<ConsolidatedStoreReport | null>(null);
  const [totalsLoading, setTotalsLoading] = useState(true);
  const [totalsFailed, setTotalsFailed] = useState(false);

  const [sales, setSales] = useState<Sale[]>([]);
  const [meta, setMeta] = useState<Paginated<Sale>["meta"]>(INITIAL_META);
  const [page, setPage] = useState(1);
  const [salesLoading, setSalesLoading] = useState(true);
  const [salesError, setSalesError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [detailId, setDetailId] = useState<string | null>(null);
  const [detail, setDetail] = useState<Sale | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailToken, setDetailToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setTotalsLoading(true);
    setTotalsFailed(false);

    businessApi
      .consolidatedReport({ start_date: from, end_date: to })
      .then((report) => {
        if (cancelled) return;
        setTotals(report.stores.find((row) => row.store_id === storeId) ?? null);
      })
      .catch(() => {
        if (!cancelled) {
          setTotals(null);
          setTotalsFailed(true);
        }
      })
      .finally(() => {
        if (!cancelled) setTotalsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [storeId, from, to]);

  useEffect(() => {
    let cancelled = false;
    setSalesLoading(true);
    setSalesError(null);

    businessApi
      .storeSales(storeId, { page, limit: PAGE_LIMIT, start_date: from, end_date: to })
      .then((response) => {
        if (cancelled) return;
        setSales(response.data);
        setMeta(response.meta);
      })
      .catch(() => {
        if (cancelled) return;
        setSales([]);
        setMeta(INITIAL_META);
        setSalesError(SALES_ERROR);
      })
      .finally(() => {
        if (!cancelled) setSalesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [storeId, page, from, to, reloadToken]);

  useEffect(() => {
    if (detailId === null) {
      setDetail(null);
      setDetailError(null);
      setDetailLoading(false);
      return;
    }

    let cancelled = false;
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);

    businessApi
      .storeSale(storeId, detailId)
      .then((sale) => {
        if (!cancelled) setDetail(sale);
      })
      .catch(() => {
        if (!cancelled) setDetailError(DETAIL_ERROR);
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [storeId, detailId, detailToken]);

  const subtitle = isArchived ? ARCHIVED_NOTE : LIVE_NOTE;

  return (
    <SlidePanel open onClose={onClose} size="lg" title={`Historial de ${storeName}`} subtitle={subtitle}>
      <div className={styles.badges}>
        {isArchived && <Badge tone="neutral">Archivada</Badge>}
        {isPrimary && <Badge tone="primary">Principal</Badge>}
      </div>

      <div className={styles.totals} aria-label="Totales de la sucursal">
        {totalsLoading ? (
          [0, 1, 2].map((index) => (
            <div key={index} className={styles.totalCard} aria-hidden="true">
              <Skeleton height="0.7rem" width="55%" />
              <Skeleton height="1.2rem" width="40%" />
            </div>
          ))
        ) : (
          <>
            <article className={styles.totalCard}>
              <span className={styles.totalLabel}>Ventas</span>
              <span className={styles.totalValue}>
                {formatCurrency(amount(totals?.total_revenue))}
              </span>
            </article>
            <article className={styles.totalCard}>
              <span className={styles.totalLabel}>Gastos</span>
              <span className={styles.totalValue}>
                {formatCurrency(amount(totals?.total_expenses))}
              </span>
            </article>
            <article className={styles.totalCard}>
              <span className={styles.totalLabel}>Operaciones</span>
              <span className={styles.totalValue}>{formatNumber(amount(totals?.total_sales))}</span>
            </article>
          </>
        )}
      </div>

      {totalsFailed && (
        <p className={styles.notice} role="status">
          {TOTALS_ERROR}
        </p>
      )}

      {detailId === null ? (
        <section className={styles.block} aria-labelledby="store-history-sales">
          <div className={styles.blockHead}>
            <h3 className={styles.blockTitle} id="store-history-sales">
              Ventas
            </h3>
            <span className={styles.count}>{formatNumber(meta.total)}</span>
          </div>

          <DataTable<Sale>
            columns={SALE_COLUMNS}
            rows={sales}
            rowKey={(row) => row.id}
            loading={salesLoading}
            error={salesError ?? undefined}
            onRetry={() => setReloadToken((token) => token + 1)}
            emptyIcon={Receipt}
            emptyTitle="Sin ventas"
            emptyMessage="Esta sucursal todavía no tiene ventas registradas en el período."
            onRowClick={(row) => setDetailId(row.id)}
            footer={
              meta.totalPages > 1 ? (
                <Pagination
                  page={meta.page}
                  totalPages={meta.totalPages}
                  total={meta.total}
                  limit={meta.limit}
                  onPageChange={setPage}
                />
              ) : null
            }
          />
        </section>
      ) : (
        <section className={styles.block} aria-labelledby="store-history-sale">
          <div className={styles.detailHead}>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              icon={ArrowLeft}
              onClick={() => setDetailId(null)}
            >
              Volver al historial
            </Button>
            <h3 className={styles.blockTitle} id="store-history-sale">
              Venta #{shortSaleId(detailId)}
            </h3>
          </div>

          {detailLoading ? (
            <div className={styles.detailSkeleton} aria-hidden="true">
              <Skeleton height="0.9rem" width="60%" />
              <Skeleton height="0.9rem" width="45%" />
              <Skeleton height="0.9rem" width="70%" />
            </div>
          ) : detailError !== null ? (
            <ErrorState message={detailError} onRetry={() => setDetailToken((token) => token + 1)} />
          ) : detail === null ? null : (
            <div className={styles.detail}>
              <div className={styles.badges}>
                <Badge tone={detail.status === "anulada" ? "danger" : "success"}>
                  {detail.status === "anulada" ? "Anulada" : "Completada"}
                </Badge>
                {detail.prescription_id ? <Badge tone="rx">Receta</Badge> : null}
              </div>

              <DetailList sections={saleSections(detail)} />

              <DataTable<SaleItem>
                columns={ITEM_COLUMNS}
                rows={detail.items}
                rowKey={(row) => row.id}
                emptyIcon={Package}
                emptyTitle="Venta sin ítems"
                emptyMessage="Esta venta no tiene líneas registradas."
              />

              <div className={styles.detailTotals}>
                <div className={styles.detailRow}>
                  <span>Subtotal</span>
                  <span className={styles.detailValue}>{formatCurrency(detail.subtotal)}</span>
                </div>
                <div className={cx(styles.detailRow, styles.detailGrand)}>
                  <span>Total</span>
                  <span>{formatCurrency(detail.total)}</span>
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </SlidePanel>
  );
}
