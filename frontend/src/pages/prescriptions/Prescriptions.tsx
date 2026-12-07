/* Prescriptions screen: search and status filters, paginated table whose rows
   open the detail panel, the create/edit dialog and the confirmations. */

import { useState } from "react";
import { CheckCircle2, Eye, Plus, Trash2 } from "lucide-react";
import { ApiError, prescriptionsApi } from "@/lib/api";
import type { Prescription, PrescriptionStatus } from "@/lib/api";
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
import type { BadgeTone, Column, SelectOption } from "@/components/ui";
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
import { PrescriptionModal } from "@/components/prescriptions/PrescriptionModal";
import { PrescriptionPanel } from "@/components/prescriptions/PrescriptionPanel";
import { usePrescriptionsQuery } from "@/components/prescriptions/usePrescriptionsQuery";
import { formatDate, formatNumber } from "@/lib/utils/format";
import styles from "./Prescriptions.module.css";

const STATUS_LABELS: Record<PrescriptionStatus, string> = {
  pendiente: "Pendiente",
  validada: "Validada",
  expirada: "Expirada",
  anulada: "Anulada",
};

const STATUS_TONES: Record<PrescriptionStatus, BadgeTone> = {
  pendiente: "warning",
  validada: "success",
  expirada: "danger",
  anulada: "neutral",
};

const STATUS_OPTIONS: SelectOption[] = [
  { value: "", label: "Todos" },
  ...(Object.keys(STATUS_LABELS) as PrescriptionStatus[]).map((status) => ({
    value: status,
    label: STATUS_LABELS[status],
  })),
];

function toStatusFilter(value: string): PrescriptionStatus | undefined {
  return (Object.keys(STATUS_LABELS) as PrescriptionStatus[]).find((status) => status === value);
}

function isExpired(prescription: Prescription): boolean {
  if (!prescription.expiry_date) return false;
  const expiry = new Date(prescription.expiry_date);
  if (Number.isNaN(expiry.getTime())) return false;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return expiry.getTime() < startOfToday;
}

function describeTotal(total: number): string {
  return total === 1 ? "1 receta registrada" : `${formatNumber(total)} recetas registradas`;
}

export function Prescriptions() {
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
  } = usePrescriptionsQuery();
  const toast = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Prescription | null>(null);
  const [panelTarget, setPanelTarget] = useState<Prescription | null>(null);
  const [validateTarget, setValidateTarget] = useState<Prescription | null>(null);
  const [validating, setValidating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Prescription | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeFilters = countActiveFilters(status !== undefined);

  function closeModal() {
    setModalOpen(false);
    setEditTarget(null);
  }

  function openCreate() {
    setEditTarget(null);
    setModalOpen(true);
  }

  function editFromPanel(prescription: Prescription) {
    setPanelTarget(null);
    setEditTarget(prescription);
    setModalOpen(true);
  }

  function validateFromPanel(prescription: Prescription) {
    setPanelTarget(null);
    setValidateTarget(prescription);
  }

  function deleteFromPanel(prescription: Prescription) {
    setPanelTarget(null);
    setDeleteTarget(prescription);
  }

  async function confirmValidate() {
    if (!validateTarget) return;

    setValidating(true);
    try {
      await prescriptionsApi.validate(validateTarget.id);
      toast.success("Receta validada", validateTarget.number);
      setValidateTarget(null);
      refresh();
    } catch (cause) {
      toast.error(
        "No se pudo validar la receta",
        ApiError.isApiError(cause) ? cause.message : "Intentá de nuevo en unos segundos.",
      );
    } finally {
      setValidating(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;

    setDeleting(true);
    try {
      await prescriptionsApi.remove(deleteTarget.id);
      toast.success("Receta eliminada", deleteTarget.number);
      setDeleteTarget(null);
      refresh();
    } catch (cause) {
      toast.error(
        "No se pudo eliminar la receta",
        ApiError.isApiError(cause) ? cause.message : "Intentá de nuevo en unos segundos.",
      );
    } finally {
      setDeleting(false);
    }
  }

  const columns: Column<Prescription>[] = [
    {
      key: "number",
      header: "Receta",
      render: (row) => (
        <div className={styles.primaryCell}>
          <span className={styles.primaryValue}>{row.number}</span>
          <span className={styles.secondaryValue}>{row.doctor_name ?? "Sin médico registrado"}</span>
        </div>
      ),
    },
    {
      key: "client_name",
      header: "Cliente",
      render: (row) =>
        row.client_name ? (
          <span className={styles.clientName}>{row.client_name}</span>
        ) : (
          <span className={styles.mutedValue}>Sin cliente asociado</span>
        ),
    },
    {
      key: "dates",
      header: "Emisión / Vencimiento",
      render: (row) => (
        <div className={styles.primaryCell}>
          <span className={styles.primaryValue}>{formatDate(row.issue_date)}</span>
          <span className={styles.expiryRow}>
            <span className={styles.secondaryValue}>{formatDate(row.expiry_date)}</span>
            {isExpired(row) ? <Badge tone="danger">Vencida</Badge> : null}
          </span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Estado",
      width: "132px",
      render: (row) => <Badge tone={STATUS_TONES[row.status]}>{STATUS_LABELS[row.status]}</Badge>,
    },
    {
      key: "actions",
      header: "Acciones",
      align: "right",
      width: "148px",
      render: (row) => (
        <span className={styles.actions}>
          {row.status === "pendiente" ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Validar la receta ${row.number}`}
              onClick={(event) => {
                event.stopPropagation();
                setValidateTarget(row);
              }}
            >
              <CheckCircle2 size={16} className={styles.validateIcon} aria-hidden="true" />
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Ver el detalle de la receta ${row.number}`}
            onClick={(event) => {
              event.stopPropagation();
              setPanelTarget(row);
            }}
          >
            <Eye size={16} aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Eliminar la receta ${row.number}`}
            onClick={(event) => {
              event.stopPropagation();
              setDeleteTarget(row);
            }}
          >
            <Trash2 size={16} className={styles.deleteIcon} aria-hidden="true" />
          </Button>
        </span>
      ),
    },
  ];

  return (
    <>
      <PageTitle
        eyebrow="Clientes"
        title="Recetas"
        subtitle={describeTotal(total)}
        actions={
          <Button type="button" variant="primary" icon={Plus} onClick={openCreate}>
            Nueva receta
          </Button>
        }
      />

      <FilterBar
        search={
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Buscar por número, médico o cliente…"
            label="Buscar receta"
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
        <FilterField label="Estado" htmlFor="prescriptions-filter-status" minWidth="180px">
          <Select
            id="prescriptions-filter-status"
            size="compact"
            options={STATUS_OPTIONS}
            value={status ?? ""}
            onChange={(value) => setStatus(toStatusFilter(value))}
          />
        </FilterField>
      </FilterPanel>

      <DataTable<Prescription>
        columns={columns}
        rows={items}
        rowKey={(row) => row.id}
        loading={loading}
        error={error ?? undefined}
        onRetry={refresh}
        onRowClick={setPanelTarget}
        emptyIcon={CheckCircle2}
        emptyTitle="Sin recetas"
        emptyMessage="Todavía no hay recetas registradas. Usá «Nueva receta» para registrar la primera prescripción."
        footer={
          <div className={styles.paginationSlot}>
            <Pagination page={page} totalPages={totalPages} total={total} limit={limit} onPageChange={setPage} />
          </div>
        }
      />

      <PrescriptionModal
        open={modalOpen}
        prescription={editTarget}
        onClose={closeModal}
        onSaved={refresh}
      />

      <PrescriptionPanel
        prescription={panelTarget}
        onClose={() => setPanelTarget(null)}
        onValidate={validateFromPanel}
        onEdit={editFromPanel}
        onDelete={deleteFromPanel}
      />

      <ConfirmDialog
        open={validateTarget !== null}
        tone="primary"
        title="Validar receta"
        message={`¿Confirmás la validación de la receta “${validateTarget?.number ?? ""}”? Al validarla se autoriza el despacho de los medicamentos indicados.`}
        confirmLabel="Sí, validar"
        loading={validating}
        onClose={() => setValidateTarget(null)}
        onConfirm={() => {
          void confirmValidate();
        }}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        tone="danger"
        title="Eliminar receta"
        message={`¿Seguro que querés eliminar la receta “${deleteTarget?.number ?? ""}”? Esta acción no se puede deshacer.`}
        confirmLabel="Sí, eliminar"
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          void confirmDelete();
        }}
      />
    </>
  );
}
