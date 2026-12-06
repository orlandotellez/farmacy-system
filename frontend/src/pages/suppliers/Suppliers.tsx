/* Suppliers catalogue screen: borderless filter bar with the state select behind an
   inline disclosure panel, paginated table, create/edit dialog and delete confirmation. */

import { useState } from "react";
import { Pencil, Plus, Trash2, Truck } from "lucide-react";
import { ApiError, suppliersApi } from "@/lib/api";
import type { Supplier } from "@/lib/api";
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
import { SupplierModal } from "@/components/suppliers/SupplierModal";
import { SupplierPanel } from "@/components/suppliers/SupplierPanel";
import { useSuppliersQuery } from "@/components/suppliers/useSuppliersQuery";
import { formatNumber } from "@/lib/utils/format";
import styles from "./Suppliers.module.css";

const STATUS_OPTIONS: SelectOption[] = [
  { value: "", label: "Todos" },
  { value: "true", label: "Activos" },
  { value: "false", label: "Inactivos" },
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

function describeTotal(total: number): string {
  return total === 1 ? "1 proveedor registrado" : `${formatNumber(total)} proveedores registrados`;
}

export function Suppliers() {
  const {
    items,
    loading,
    error,
    page,
    limit,
    total,
    totalPages,
    search,
    isActive,
    setSearch,
    setIsActive,
    resetFilters,
    setPage,
    refresh,
  } = useSuppliersQuery();
  const toast = useToast();

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [selected, setSelected] = useState<Supplier | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filterCount = countActiveFilters(isActive !== undefined);

  function openCreate() {
    setSelected(null);
    setEditing(null);
    setModalOpen(true);
  }

  function openDetail(supplier: Supplier) {
    setModalOpen(false);
    setSelected(supplier);
  }

  function openEdit(supplier: Supplier) {
    setSelected(null);
    setEditing(supplier);
    setModalOpen(true);
  }

  function openDelete(supplier: Supplier) {
    setSelected(null);
    setDeleteTarget(supplier);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;

    setDeleting(true);
    try {
      await suppliersApi.remove(deleteTarget.id);
      toast.success("Proveedor eliminado", deleteTarget.name);
      setDeleteTarget(null);
      refresh();
    } catch (cause) {
      toast.error(
        "No se pudo eliminar el proveedor",
        ApiError.isApiError(cause) ? cause.message : "Intentá de nuevo en unos segundos.",
      );
    } finally {
      setDeleting(false);
    }
  }

  const columns: Column<Supplier>[] = [
    {
      key: "name",
      header: "Proveedor",
      render: (row) => (
        <div className={styles.stack}>
          <span className={styles.nameValue}>{row.name}</span>
          <span className={styles.metaValue}>{row.company ?? "Sin empresa registrada"}</span>
        </div>
      ),
    },
    {
      key: "contact",
      header: "Contacto",
      render: (row) => (
        <div className={styles.stack}>
          <span className={styles.contactValue}>{row.contact_name ?? "Sin contacto"}</span>
          <span className={styles.metaValue}>{row.phone ?? "Sin teléfono"}</span>
        </div>
      ),
    },
    {
      key: "email",
      header: "Correo",
      render: (row) =>
        row.email && row.email.length > 0 ? (
          <span className={styles.email} title={row.email}>
            {row.email}
          </span>
        ) : (
          <span className={styles.mutedValue}>Sin correo</span>
        ),
    },
    {
      key: "is_active",
      header: "Estado",
      render: (row) => (
        <Badge tone={row.is_active ? "success" : "neutral"}>{row.is_active ? "Activo" : "Inactivo"}</Badge>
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
            aria-label={`Editar ${row.name}`}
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
            className={styles.deleteButton}
            aria-label={`Eliminar ${row.name}`}
            onClick={(event) => {
              event.stopPropagation();
              openDelete(row);
            }}
          >
            <Trash2 size={16} aria-hidden="true" />
          </Button>
        </span>
      ),
    },
  ];

  return (
    <>
      <PageTitle
        eyebrow="Catálogo"
        title="Proveedores"
        subtitle={describeTotal(total)}
        actions={
          <Button type="button" variant="primary" icon={Plus} onClick={openCreate}>
            Nuevo proveedor
          </Button>
        }
      />

      <FilterBar
        search={
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Buscar por nombre, empresa o contacto…"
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
        <FilterField label="Estado" htmlFor="suppliers-filter-active" minWidth="180px">
          <Select
            id="suppliers-filter-active"
            size="compact"
            options={STATUS_OPTIONS}
            value={fromBooleanFilter(isActive)}
            onChange={(value) => setIsActive(toBooleanFilter(value))}
          />
        </FilterField>
      </FilterPanel>

      <DataTable<Supplier>
        columns={columns}
        rows={items}
        rowKey={(row) => row.id}
        loading={loading}
        error={error ?? undefined}
        onRetry={refresh}
        onRowClick={openDetail}
        emptyIcon={Truck}
        emptyTitle="Sin proveedores"
        emptyMessage="Todavía no hay proveedores registrados. Usá «Nuevo proveedor» para dar de alta el primero y asociarlo a tus medicamentos."
        footer={
          <div className={styles.paginationSlot}>
            <Pagination page={page} totalPages={totalPages} total={total} limit={limit} onPageChange={setPage} />
          </div>
        }
      />

      <SupplierPanel
        supplier={selected}
        onClose={() => setSelected(null)}
        onEdit={openEdit}
        onDelete={openDelete}
      />

      <SupplierModal
        open={modalOpen}
        supplier={editing}
        onClose={() => setModalOpen(false)}
        onSaved={refresh}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        tone="danger"
        title="Eliminar proveedor"
        message={`¿Seguro que querés eliminar “${deleteTarget?.name ?? ""}” del catálogo? Esta acción no se puede deshacer.`}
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
