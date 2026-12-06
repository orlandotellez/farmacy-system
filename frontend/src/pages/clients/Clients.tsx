/* Clients screen: search toolbar, paginated table whose rows open the client
   detail panel, the client dialog and the purchase history panel. */

import { useState } from "react";
import { History, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import { ApiError, clientsApi } from "@/lib/api";
import type { Client } from "@/lib/api";
import {
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  Input,
  PageTitle,
  Pagination,
  useToast,
} from "@/components/ui";
import type { Column } from "@/components/ui";
import { ClientModal } from "@/components/clients/ClientModal";
import { ClientHistoryPanel } from "@/components/clients/ClientHistoryPanel";
import { ClientPanel } from "@/components/clients/ClientPanel";
import { useClientsQuery } from "@/components/clients/useClientsQuery";
import { formatNumber } from "@/lib/utils/format";
import styles from "./Clients.module.css";

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  cedula: "Cédula",
  ruc: "RUC",
  pasaporte: "Pasaporte",
  otro: "Otro",
};

function describeDocument(client: Client): string {
  const type = DOCUMENT_TYPE_LABELS[client.document_type] ?? client.document_type;
  const number = client.document_number?.trim();
  if (type.length === 0 && !number) return "Sin documento registrado";
  if (!number) return type;
  return `${type} · ${number}`;
}

function describeTotal(total: number): string {
  return total === 1 ? "1 cliente registrado" : `${formatNumber(total)} clientes registrados`;
}

export function Clients() {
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
  } = useClientsQuery();
  const toast = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [panelClient, setPanelClient] = useState<Client | null>(null);
  const [historyTarget, setHistoryTarget] = useState<Client | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);
  const [deleting, setDeleting] = useState(false);

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(client: Client) {
    setEditing(client);
    setModalOpen(true);
  }

  function editFromPanel(client: Client) {
    setPanelClient(null);
    openEdit(client);
  }

  function deleteFromPanel(client: Client) {
    setPanelClient(null);
    setDeleteTarget(client);
  }

  function historyFromPanel(client: Client) {
    setPanelClient(null);
    setHistoryTarget(client);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;

    setDeleting(true);
    try {
      await clientsApi.remove(deleteTarget.id);
      toast.success("Cliente eliminado", deleteTarget.full_name);
      setDeleteTarget(null);
      refresh();
    } catch (cause) {
      toast.error(
        "No se pudo eliminar el cliente",
        ApiError.isApiError(cause) ? cause.message : "Intentá de nuevo en unos segundos.",
      );
    } finally {
      setDeleting(false);
    }
  }

  const columns: Column<Client>[] = [
    {
      key: "full_name",
      header: "Cliente",
      render: (row) => (
        <div className={styles.clientCell}>
          <span className={styles.clientName}>{row.full_name}</span>
          <span className={styles.clientMeta}>{describeDocument(row)}</span>
        </div>
      ),
    },
    {
      key: "contact",
      header: "Contacto",
      render: (row) => {
        const phone = row.phone?.trim() ?? "";
        const email = row.email?.trim() ?? "";
        if (phone.length === 0 && email.length === 0) {
          return <span className={styles.mutedValue}>Sin contacto registrado</span>;
        }
        return (
          <div className={styles.clientCell}>
            <span className={styles.contactValue}>{phone.length > 0 ? phone : "Sin teléfono"}</span>
            <span className={styles.clientMeta}>{email.length > 0 ? email : "Sin correo"}</span>
          </div>
        );
      },
    },
    {
      key: "is_frequent",
      header: "Frecuente",
      width: "132px",
      render: (row) =>
        row.is_frequent ? (
          <Badge tone="primary">Frecuente</Badge>
        ) : (
          <span className={styles.mutedValue}>Ocasional</span>
        ),
    },
    {
      key: "actions",
      header: "Acciones",
      align: "right",
      width: "148px",
      render: (row) => (
        <span className={styles.actions}>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Ver historial de ${row.full_name}`}
            onClick={(event) => {
              event.stopPropagation();
              setHistoryTarget(row);
            }}
          >
            <History size={16} aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Editar ${row.full_name}`}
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
            aria-label={`Eliminar ${row.full_name}`}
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
        title="Clientes"
        subtitle={describeTotal(total)}
        actions={
          <Button type="button" variant="primary" icon={Plus} onClick={openCreate}>
            Nuevo cliente
          </Button>
        }
      />

      <div className={styles.toolbar}>
        <div className={styles.searchSlot}>
          <Input
            label="Buscar"
            type="search"
            icon={Search}
            autoComplete="off"
            placeholder="Buscar por nombre, documento o teléfono…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      <DataTable<Client>
        columns={columns}
        rows={items}
        rowKey={(row) => row.id}
        loading={loading}
        error={error ?? undefined}
        onRetry={refresh}
        onRowClick={setPanelClient}
        emptyIcon={Users}
        emptyTitle="Sin clientes"
        emptyMessage="Todavía no hay clientes registrados. Usá «Nuevo cliente» para crear el primero y asociarle ventas y recetas."
        footer={
          <div className={styles.paginationSlot}>
            <Pagination page={page} totalPages={totalPages} total={total} limit={limit} onPageChange={setPage} />
          </div>
        }
      />

      <ClientModal
        open={modalOpen}
        client={editing}
        onClose={() => setModalOpen(false)}
        onSaved={refresh}
      />

      <ClientPanel
        client={panelClient}
        onClose={() => setPanelClient(null)}
        onEdit={editFromPanel}
        onDelete={deleteFromPanel}
        onHistory={historyFromPanel}
      />

      <ClientHistoryPanel
        open={historyTarget !== null}
        client={historyTarget}
        onClose={() => setHistoryTarget(null)}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        tone="danger"
        title="Eliminar cliente"
        message={`¿Seguro que querés eliminar a “${deleteTarget?.full_name ?? ""}”? El cliente dejará de aparecer en el listado y no se puede deshacer.`}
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
