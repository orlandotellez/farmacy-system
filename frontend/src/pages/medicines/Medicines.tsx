/* Medicines catalogue screen: borderless filter bar with the filter selects behind
   an inline disclosure panel, paginated table, create/edit dialog and delete confirmation. */

import { useState } from "react";
import { Pencil, Pill, Plus, Trash2 } from "lucide-react";
import { ApiError, medicinesApi } from "@/lib/api";
import type { Medicine } from "@/lib/api";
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
import type { BadgeTone, Column, SelectOption } from "@/components/ui";
import { MedicineModal } from "@/components/medicines/MedicineModal";
import { MedicinePanel } from "@/components/medicines/MedicinePanel";
import { useMedicinesQuery } from "@/components/medicines/useMedicinesQuery";
import { formatCurrency, formatNumber } from "@/lib/utils/format";
import styles from "./Medicines.module.css";

const ACTIVE_OPTIONS: SelectOption[] = [
  { value: "", label: "Todos" },
  { value: "true", label: "Activos" },
  { value: "false", label: "Inactivos" },
];

const PRESCRIPTION_OPTIONS: SelectOption[] = [
  { value: "", label: "Todos" },
  { value: "true", label: "Con receta" },
  { value: "false", label: "Sin receta" },
];

function toBooleanFilter(value: string): boolean | undefined {
  if (value === "true") return true;
  if (value === "false") return false;
  return undefined;
}

function fromBooleanFilter(value: boolean | undefined): string {
  if (value === true) return "true";
  if (value === false) return "false";
  return "";
}

function stockTone(medicine: Medicine): BadgeTone {
  if (medicine.stock <= 0) return "danger";
  if (medicine.stock <= medicine.low_stock_threshold) return "warning";
  return "success";
}

function stockLabel(medicine: Medicine): string {
  if (medicine.stock <= 0) return "Sin stock";
  if (medicine.stock <= medicine.low_stock_threshold) return "Bajo mínimo";
  return "Disponible";
}

function describeMedicine(medicine: Medicine): string {
  const details = [medicine.generic_name, medicine.concentration, medicine.presentation].filter(
    (value): value is string => typeof value === "string" && value.length > 0,
  );
  return details.length > 0 ? details.join(" · ") : "Sin principio activo registrado";
}

function describeTotal(total: number): string {
  return total === 1 ? "1 medicamento registrado" : `${formatNumber(total)} medicamentos registrados`;
}

export function Medicines() {
  const {
    items,
    loading,
    error,
    page,
    limit,
    total,
    totalPages,
    search,
    active,
    requiresPrescription,
    setSearch,
    setActive,
    setRequiresPrescription,
    resetFilters,
    setPage,
    refresh,
  } = useMedicinesQuery();
  const toast = useToast();

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Medicine | null>(null);
  const [selected, setSelected] = useState<Medicine | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Medicine | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filterCount = countActiveFilters(active !== undefined, requiresPrescription !== undefined);

  function openCreate() {
    setSelected(null);
    setEditing(null);
    setModalOpen(true);
  }

  function openDetail(medicine: Medicine) {
    setModalOpen(false);
    setSelected(medicine);
  }

  function openEdit(medicine: Medicine) {
    setSelected(null);
    setEditing(medicine);
    setModalOpen(true);
  }

  function openDelete(medicine: Medicine) {
    setSelected(null);
    setDeleteTarget(medicine);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;

    setDeleting(true);
    try {
      await medicinesApi.remove(deleteTarget.id);
      toast.success("Medicamento eliminado", deleteTarget.commercial_name);
      setDeleteTarget(null);
      refresh();
    } catch (cause) {
      toast.error(
        "No se pudo eliminar el medicamento",
        ApiError.isApiError(cause) ? cause.message : "Intentá de nuevo en unos segundos.",
      );
    } finally {
      setDeleting(false);
    }
  }

  const columns: Column<Medicine>[] = [
    {
      key: "commercial_name",
      header: "Medicamento",
      render: (row) => (
        <div className={styles.medicineCell}>
          <span className={styles.medicineName}>{row.commercial_name}</span>
          <span className={styles.medicineMeta}>{describeMedicine(row)}</span>
        </div>
      ),
    },
    {
      key: "category",
      header: "Categoría",
      render: (row) => row.category?.name ?? <span className={styles.mutedValue}>Sin categoría</span>,
    },
    {
      key: "stock",
      header: "Stock",
      render: (row) => (
        <span className={styles.stockCell}>
          <span className={styles.stockValue}>{formatNumber(row.stock)}</span>
          <Badge tone={stockTone(row)}>{stockLabel(row)}</Badge>
        </span>
      ),
    },
    {
      key: "sale_price",
      header: "Precio",
      align: "right",
      render: (row) => <span className={styles.price}>{formatCurrency(row.sale_price)}</span>,
    },
    {
      key: "tags",
      header: "Etiquetas",
      render: (row) => (
        <span className={styles.tags}>
          {row.requires_prescription ? <Badge tone="rx">Rx</Badge> : null}
          {row.is_controlled ? <Badge tone="warning">Controlado</Badge> : null}
          {!row.requires_prescription && !row.is_controlled ? (
            <span className={styles.mutedValue}>Sin etiquetas</span>
          ) : null}
        </span>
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
            aria-label={`Editar ${row.commercial_name}`}
            onClick={(event) => {
              event.stopPropagation();
              openEdit(row);
            }}
          >
            <Pencil size={16} aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Eliminar ${row.commercial_name}`}
            onClick={(event) => {
              event.stopPropagation();
              openDelete(row);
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
        eyebrow="Catálogo"
        title="Medicamentos"
        subtitle={describeTotal(total)}
        actions={
          <Button type="button" variant="primary" icon={Plus} onClick={openCreate}>
            Nuevo medicamento
          </Button>
        }
      />

      <FilterBar
        search={
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Buscar por nombre, principio activo o código…"
          />
        }
        actions={
          <>
            <FilterButton
              open={filtersOpen}
              onToggle={() => setFiltersOpen((open) => !open)}
              count={filterCount}
            />
            {filterCount > 0 ? <ClearFiltersButton onClick={resetFilters} /> : null}
          </>
        }
      />

      <FilterPanel open={filtersOpen} id={FILTER_PANEL_ID}>
        <FilterField label="Estado" htmlFor="medicines-filter-active" minWidth="180px">
          <Select
            id="medicines-filter-active"
            size="compact"
            options={ACTIVE_OPTIONS}
            value={fromBooleanFilter(active)}
            onChange={(value) => setActive(toBooleanFilter(value))}
          />
        </FilterField>
        <FilterField label="Receta" htmlFor="medicines-filter-prescription" minWidth="180px">
          <Select
            id="medicines-filter-prescription"
            size="compact"
            options={PRESCRIPTION_OPTIONS}
            value={fromBooleanFilter(requiresPrescription)}
            onChange={(value) => setRequiresPrescription(toBooleanFilter(value))}
          />
        </FilterField>
      </FilterPanel>

      <DataTable<Medicine>
        columns={columns}
        rows={items}
        rowKey={(row) => row.id}
        loading={loading}
        error={error ?? undefined}
        onRetry={refresh}
        onRowClick={openDetail}
        emptyIcon={Pill}
        emptyTitle="Catálogo vacío"
        emptyMessage="Todavía no hay medicamentos registrados. Usá «Nuevo medicamento» para dar de alta el primero y empezar a vender."
        footer={
          <div className={styles.paginationSlot}>
            <Pagination page={page} totalPages={totalPages} total={total} limit={limit} onPageChange={setPage} />
          </div>
        }
      />

      <MedicinePanel
        medicine={selected}
        onClose={() => setSelected(null)}
        onEdit={openEdit}
        onDelete={openDelete}
      />

      <MedicineModal
        open={modalOpen}
        medicine={editing}
        onClose={() => setModalOpen(false)}
        onSaved={refresh}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        tone="danger"
        title="Eliminar medicamento"
        message={`¿Seguro que querés eliminar “${deleteTarget?.commercial_name ?? ""}” del catálogo? Esta acción no se puede deshacer.`}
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
