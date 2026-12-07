/* Users screen: staff list with search and role filters, create/edit dialog,
   slide-in user detail panel and guarded deletion that never lets an administrator
   remove their own account. */

import { useState } from "react";
import { Pencil, Plus, Trash2, UserRound } from "lucide-react";
import { ApiError, usersApi } from "@/lib/api";
import type { Role, User } from "@/lib/api";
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
import { UserModal } from "@/components/users/UserModal";
import { UserPanel } from "@/components/users/UserPanel";
import { SELF_DELETE_TITLE } from "@/components/users/userGuard";
import { useUsersQuery } from "@/components/users/useUsersQuery";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { useAuthStore } from "@/lib/auth/store";
import { formatDate, formatNumber } from "@/lib/utils/format";
import styles from "./Users.module.css";

const ROLES: Role[] = ["admin", "farmaceutico", "cajero", "bodeguero"];

const ROLE_FILTER_OPTIONS: SelectOption[] = [
  { value: "", label: "Todos" },
  ...ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role] })),
];

function toRoleFilter(value: string): Role | undefined {
  return ROLES.find((role) => role === value);
}

function describeTotal(total: number): string {
  return total === 1 ? "1 usuario registrado" : `${formatNumber(total)} usuarios registrados`;
}

export function Users() {
  const {
    items,
    loading,
    error,
    page,
    limit,
    total,
    totalPages,
    search,
    role,
    setSearch,
    setRole,
    setPage,
    resetFilters,
    refresh,
  } = useUsersQuery();
  const toast = useToast();
  const currentUserId = useAuthStore((state) => state.user?.id);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [detailTarget, setDetailTarget] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeFilters = countActiveFilters(role !== undefined);

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(user: User) {
    setEditing(user);
    setModalOpen(true);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;

    setDeleting(true);
    try {
      await usersApi.remove(deleteTarget.id);
      toast.success("Usuario eliminado", deleteTarget.name);
      setDeleteTarget(null);
      refresh();
    } catch (cause) {
      toast.error(
        "No se pudo eliminar el usuario",
        ApiError.isApiError(cause) ? cause.message : "Intentá de nuevo en unos segundos.",
      );
    } finally {
      setDeleting(false);
    }
  }

  const columns: Column<User>[] = [
    {
      key: "name",
      header: "Usuario",
      render: (row) => (
        <div className={styles.userCell}>
          <span className={styles.userName}>{row.name}</span>
          <span className={styles.userEmail}>{row.email}</span>
        </div>
      ),
    },
    {
      key: "role",
      header: "Rol",
      render: (row) => <Badge tone="neutral">{ROLE_LABELS[row.role]}</Badge>,
    },
    {
      key: "email_verified",
      header: "Estado",
      render: (row) =>
        row.email_verified ? (
          <Badge tone="success">Verificado</Badge>
        ) : (
          <Badge tone="warning">Sin verificar</Badge>
        ),
    },
    {
      key: "created_at",
      header: "Alta",
      render: (row) => <span className={styles.date}>{formatDate(row.created_at)}</span>,
    },
    {
      key: "actions",
      header: "Acciones",
      align: "right",
      width: "108px",
      render: (row) => {
        const isSelf = row.id === currentUserId;

        return (
          <span className={styles.actions}>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Editar ${row.name}`}
              title={`Editar ${row.name}`}
              onClick={(event) => {
                event.stopPropagation();
                openEdit(row);
              }}
              onKeyDown={(event) => event.stopPropagation()}
            >
              <Pencil size={16} aria-hidden="true" />
            </Button>
            <span className={styles.actionSlot} title={isSelf ? SELF_DELETE_TITLE : `Eliminar ${row.name}`}>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Eliminar ${row.name}`}
                disabled={isSelf}
                onClick={(event) => {
                  event.stopPropagation();
                  setDeleteTarget(row);
                }}
                onKeyDown={(event) => event.stopPropagation()}
              >
                <Trash2 size={16} className={styles.deleteIcon} aria-hidden="true" />
              </Button>
            </span>
          </span>
        );
      },
    },
  ];

  return (
    <>
      <PageTitle
        eyebrow="Administración"
        title="Usuarios"
        subtitle={describeTotal(total)}
        actions={
          <Button type="button" variant="primary" icon={Plus} onClick={openCreate}>
            Nuevo usuario
          </Button>
        }
      />

      <FilterBar
        search={
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Buscar por nombre o correo…"
            label="Buscar usuario"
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
        <FilterField label="Rol" htmlFor="users-filter-role" minWidth="190px">
          <Select
            id="users-filter-role"
            size="compact"
            options={ROLE_FILTER_OPTIONS}
            value={role ?? ""}
            onChange={(value) => setRole(toRoleFilter(value))}
          />
        </FilterField>
      </FilterPanel>

      <DataTable<User>
        columns={columns}
        rows={items}
        rowKey={(row) => row.id}
        loading={loading}
        error={error ?? undefined}
        onRetry={refresh}
        onRowClick={(user) => setDetailTarget(user)}
        emptyIcon={UserRound}
        emptyTitle="Sin usuarios"
        emptyMessage="No hay cuentas que coincidan con el filtro. Usá «Nuevo usuario» para dar de alta la primera."
        footer={
          <div className={styles.paginationSlot}>
            <Pagination page={page} totalPages={totalPages} total={total} limit={limit} onPageChange={setPage} />
          </div>
        }
      />

      <UserModal open={modalOpen} user={editing} onClose={() => setModalOpen(false)} onSaved={refresh} />

      <UserPanel
        open={detailTarget !== null}
        user={detailTarget}
        isSelf={detailTarget?.id === currentUserId}
        onClose={() => setDetailTarget(null)}
        onEdit={(user) => {
          setDetailTarget(null);
          openEdit(user);
        }}
        onDelete={(user) => {
          setDetailTarget(null);
          setDeleteTarget(user);
        }}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        tone="danger"
        title="Eliminar usuario"
        message={`¿Seguro que querés eliminar a “${deleteTarget?.name ?? ""}”? Perderá el acceso a la sucursal y esta acción no se puede deshacer.`}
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
