/* Purchases screen: searchable order table with status gating for approval,
   reception and cancellation, and the slide-in order detail panel. */

import { useState } from "react";
import { Ban, Check, PackageCheck, Plus } from "lucide-react";
import { ApiError, purchasesApi } from "@/lib/api";
import type { Purchase } from "@/lib/api";
import {
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  PageTitle,
  Pagination,
  Select,
  useToast,
} from "@/components/ui";
import type { Column } from "@/components/ui";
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
import { PurchaseModal } from "@/components/purchases/PurchaseModal";
import { ReceivePurchaseModal } from "@/components/purchases/ReceivePurchaseModal";
import { PurchasePanel } from "@/components/purchases/PurchasePanel";
import { usePurchasesQuery } from "@/components/purchases/usePurchasesQuery";
import {
  PURCHASE_STATUS_OPTIONS,
  approvalBlockedReason,
  canApprove,
  canCancel,
  canReceive,
  cancellationBlockedReason,
  purchaseStatusLabel,
  purchaseStatusTone,
  receptionBlockedReason,
  toPurchaseStatusFilter,
} from "@/components/purchases/purchaseStatus";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils/format";
import styles from "./Purchases.module.css";

function describeTotal(total: number): string {
  return total === 1 ? "1 orden registrada" : `${formatNumber(total)} órdenes registradas`;
}

function describeLines(count: number): string {
  return count === 1 ? "1 línea" : `${formatNumber(count)} líneas`;
}

export function Purchases() {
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
  } = usePurchasesQuery();
  const toast = useToast();

  const [createOpen, setCreateOpen] = useState(false);
  const [approveTarget, setApproveTarget] = useState<Purchase | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Purchase | null>(null);
  const [receiveTarget, setReceiveTarget] = useState<Purchase | null>(null);
  const [detailTarget, setDetailTarget] = useState<Purchase | null>(null);
  const [approving, setApproving] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeFilters = countActiveFilters(status !== "");

  async function confirmApprove() {
    if (!approveTarget) return;

    setApproving(true);
    try {
      await purchasesApi.approve(approveTarget.id);
      toast.success("Orden aprobada", approveTarget.number);
      setApproveTarget(null);
      refresh();
    } catch (cause) {
      toast.error(
        "No se pudo aprobar la orden",
        ApiError.isApiError(cause) ? cause.message : "Intentá de nuevo en unos segundos.",
      );
    } finally {
      setApproving(false);
    }
  }

  async function confirmCancel() {
    if (!cancelTarget) return;

    setCancelling(true);
    try {
      await purchasesApi.cancel(cancelTarget.id);
      toast.success("Orden anulada", cancelTarget.number);
      setCancelTarget(null);
      refresh();
    } catch (cause) {
      toast.error(
        "No se pudo anular la orden",
        ApiError.isApiError(cause) ? cause.message : "Intentá de nuevo en unos segundos.",
      );
    } finally {
      setCancelling(false);
    }
  }

  const columns: Column<Purchase>[] = [
    {
      key: "number",
      header: "Orden",
      render: (row) => (
        <span className={styles.orderCell}>
          <span className={styles.orderNumber}>{row.number}</span>
          <span className={styles.orderMeta}>{formatDate(row.created_at)}</span>
        </span>
      ),
    },
    {
      key: "supplier",
      header: "Proveedor",
      render: (row) => row.supplier_name ?? <span className={styles.mutedValue}>Sin proveedor</span>,
    },
    {
      key: "items",
      header: "Artículos",
      render: (row) => <span className={styles.mutedValue}>{describeLines(row.items.length)}</span>,
    },
    {
      key: "total",
      header: "Total",
      align: "right",
      render: (row) => <span className={styles.numeric}>{formatCurrency(row.total)}</span>,
    },
    {
      key: "status",
      header: "Estado",
      render: (row) => (
        <Badge tone={purchaseStatusTone(row.status)}>{purchaseStatusLabel(row.status)}</Badge>
      ),
    },
    {
      key: "actions",
      header: "Acciones",
      align: "right",
      width: "136px",
      render: (row) => (
        <span className={styles.actions}>
          <span
            className={styles.actionSlot}
            title={canApprove(row.status) ? "Aprobar orden" : approvalBlockedReason(row.status)}
          >
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Aprobar ${row.number}`}
              disabled={!canApprove(row.status)}
              onClick={(event) => {
                event.stopPropagation();
                setApproveTarget(row);
              }}
              onKeyDown={(event) => event.stopPropagation()}
            >
              <Check size={16} aria-hidden="true" />
            </Button>
          </span>
          <span
            className={styles.actionSlot}
            title={canReceive(row.status) ? "Recibir orden" : receptionBlockedReason(row.status)}
          >
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Recibir ${row.number}`}
              disabled={!canReceive(row.status)}
              onClick={(event) => {
                event.stopPropagation();
                setReceiveTarget(row);
              }}
              onKeyDown={(event) => event.stopPropagation()}
            >
              <PackageCheck size={16} aria-hidden="true" />
            </Button>
          </span>
          <span
            className={styles.actionSlot}
            title={canCancel(row.status) ? "Anular orden" : cancellationBlockedReason(row.status)}
          >
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Anular ${row.number}`}
              disabled={!canCancel(row.status)}
              onClick={(event) => {
                event.stopPropagation();
                setCancelTarget(row);
              }}
              onKeyDown={(event) => event.stopPropagation()}
            >
              <Ban size={16} className={styles.cancelIcon} aria-hidden="true" />
            </Button>
          </span>
        </span>
      ),
    },
  ];

  return (
    <>
      <PageTitle
        eyebrow="Inventario"
        title="Compras"
        subtitle={describeTotal(total)}
        actions={
          <Button type="button" variant="primary" icon={Plus} onClick={() => setCreateOpen(true)}>
            Nueva orden
          </Button>
        }
      />

      <FilterBar
        search={
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Buscar por número de orden o proveedor…"
            label="Buscar orden de compra"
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
        <FilterField label="Estado" htmlFor="purchases-filter-status" minWidth="190px">
          <Select
            id="purchases-filter-status"
            size="compact"
            options={PURCHASE_STATUS_OPTIONS}
            value={status}
            onChange={(value) => setStatus(toPurchaseStatusFilter(value))}
          />
        </FilterField>
      </FilterPanel>

      <DataTable<Purchase>
        columns={columns}
        rows={items}
        rowKey={(row) => row.id}
        loading={loading}
        error={error ?? undefined}
        onRetry={refresh}
        onRowClick={(purchase) => setDetailTarget(purchase)}
        emptyIcon={PackageCheck}
        emptyTitle="Sin órdenes de compra"
        emptyMessage="Todavía no hay órdenes registradas. Usá «Nueva orden» para armar la primera."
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

      <PurchaseModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSaved={refresh}
      />

      <ReceivePurchaseModal
        open={receiveTarget !== null}
        purchase={receiveTarget}
        onClose={() => setReceiveTarget(null)}
        onReceived={refresh}
      />

      <PurchasePanel
        open={detailTarget !== null}
        purchase={detailTarget}
        onClose={() => setDetailTarget(null)}
        onApprove={(purchase) => {
          setDetailTarget(null);
          setApproveTarget(purchase);
        }}
        onReceive={(purchase) => {
          setDetailTarget(null);
          setReceiveTarget(purchase);
        }}
        onCancel={(purchase) => {
          setDetailTarget(null);
          setCancelTarget(purchase);
        }}
      />

      <ConfirmDialog
        open={approveTarget !== null}
        tone="primary"
        title="Aprobar orden de compra"
        message={`¿Confirmás la aprobación de la orden ${approveTarget?.number ?? ""}? Una vez aprobada se puede recibir en bodega.`}
        confirmLabel="Sí, aprobar"
        loading={approving}
        onClose={() => setApproveTarget(null)}
        onConfirm={() => {
          void confirmApprove();
        }}
      />

      <ConfirmDialog
        open={cancelTarget !== null}
        tone="danger"
        title="Anular orden de compra"
        message={`¿Seguro que querés anular la orden ${cancelTarget?.number ?? ""}? Esta acción no se puede deshacer.`}
        confirmLabel="Sí, anular"
        loading={cancelling}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          void confirmCancel();
        }}
      />
    </>
  );
}
