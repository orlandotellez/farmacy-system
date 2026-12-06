/* Categories catalogue screen: search toolbar, paginated table tied to the
   categories query hook, plus the create/edit dialog and delete confirmation. */

import { useState } from "react";
import { Pencil, Plus, Search, Tags, Trash2 } from "lucide-react";
import { ApiError, categoriesApi } from "@/lib/api";
import type { Category } from "@/lib/api";
import {
  Button,
  ConfirmDialog,
  DataTable,
  Input,
  PageTitle,
  Pagination,
  useToast,
} from "@/components/ui";
import type { Column } from "@/components/ui";
import { CategoryModal } from "@/components/categories/CategoryModal";
import { useCategoriesQuery } from "@/components/categories/useCategoriesQuery";
import { formatNumber } from "@/lib/utils/format";
import styles from "./Categories.module.css";

function describeTotal(total: number): string {
  return total === 1 ? "1 categoría registrada" : `${formatNumber(total)} categorías registradas`;
}

export function Categories() {
  const {
    items,
    loading,
    error,
    page,
    limit,
    total,
    totalPages,
    search,
    setSearch,
    setPage,
    refresh,
  } = useCategoriesQuery();
  const toast = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(category: Category) {
    setEditing(category);
    setModalOpen(true);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;

    setDeleting(true);
    try {
      await categoriesApi.remove(deleteTarget.id);
      toast.success("Categoría eliminada", deleteTarget.name);
      setDeleteTarget(null);
      refresh();
    } catch (cause) {
      toast.error(
        "No se pudo eliminar la categoría",
        ApiError.isApiError(cause) ? cause.message : "Intentá de nuevo en unos segundos.",
      );
    } finally {
      setDeleting(false);
    }
  }

  const columns: Column<Category>[] = [
    {
      key: "name",
      header: "Nombre",
      render: (row) => <span className={styles.nameValue}>{row.name}</span>,
    },
    {
      key: "description",
      header: "Descripción",
      render: (row) =>
        row.description && row.description.length > 0 ? (
          <span className={styles.description} title={row.description}>
            {row.description}
          </span>
        ) : (
          <span className={styles.mutedValue}>Sin descripción</span>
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
            onClick={() => openEdit(row)}
          >
            <Pencil size={16} aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={styles.deleteButton}
            aria-label={`Eliminar ${row.name}`}
            onClick={() => setDeleteTarget(row)}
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
        title="Categorías"
        subtitle={describeTotal(total)}
        actions={
          <Button type="button" variant="primary" icon={Plus} onClick={openCreate}>
            Nueva categoría
          </Button>
        }
      />

      <div className={styles.toolbar}>
        <Input
          label="Buscar"
          type="search"
          icon={Search}
          autoComplete="off"
          placeholder="Buscar por nombre o descripción…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <DataTable<Category>
        columns={columns}
        rows={items}
        rowKey={(row) => row.id}
        loading={loading}
        error={error ?? undefined}
        onRetry={refresh}
        emptyIcon={Tags}
        emptyTitle="Sin categorías"
        emptyMessage="Todavía no hay categorías registradas. Usá «Nueva categoría» para crear la primera y agrupar tus medicamentos."
        footer={
          <div className={styles.paginationSlot}>
            <Pagination page={page} totalPages={totalPages} total={total} limit={limit} onPageChange={setPage} />
          </div>
        }
      />

      <CategoryModal
        open={modalOpen}
        category={editing}
        onClose={() => setModalOpen(false)}
        onSaved={refresh}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        tone="danger"
        title="Eliminar categoría"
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
