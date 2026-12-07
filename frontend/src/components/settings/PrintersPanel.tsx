/* Printers panel: the store's ESC/POS fleet with status badges, per-printer test,
   probe and default actions, the create, edit and delete flows, and the slide-in
   printer detail panel. */

import { useEffect, useState } from "react";
import { Pencil, Plus, Printer as PrinterIcon, ReceiptText, ScanSearch, Star, Trash2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ApiError, printersApi } from "@/lib/api";
import type { Printer } from "@/lib/api";
import { Badge, Button, ConfirmDialog, DataTable, useToast } from "@/components/ui";
import type { Column } from "@/components/ui";
import { PrinterModal } from "@/components/settings/PrinterModal";
import { PrinterPanel } from "@/components/settings/PrinterPanel";
import {
  CONNECTION_LABELS,
  PROFILE_LABELS,
  STATUS_LABELS,
  STATUS_TONES,
  describePrinterAddress,
} from "@/components/settings/printerOptions";
import styles from "./PrintersPanel.module.css";

const LOAD_ERROR = "No se pudieron cargar las impresoras";

type PrinterAction = "test" | "probe" | "default";

interface IconActionProps {
  icon: LucideIcon;
  label: string;
  loading?: boolean;
  disabled?: boolean;
  danger?: boolean;
  onClick(): void;
}

function IconAction({ icon: Icon, label, loading, disabled, danger, onClick }: IconActionProps) {
  return (
    <span className={styles.actionSlot} title={label}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={label}
        disabled={disabled}
        loading={loading}
        onClick={(event) => {
          event.stopPropagation();
          onClick();
        }}
        onKeyDown={(event) => event.stopPropagation()}
      >
        <Icon size={16} className={danger ? styles.deleteIcon : undefined} aria-hidden="true" />
      </Button>
    </span>
  );
}

function actionKey(action: PrinterAction, id: string): string {
  return `${action}:${id}`;
}

function describeFailure(cause: unknown, fallback: string): string {
  return ApiError.isApiError(cause) ? cause.message : fallback;
}

export function PrintersPanel() {
  const toast = useToast();

  const [printers, setPrinters] = useState<Printer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [pendingKey, setPendingKey] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Printer | null>(null);
  const [detailTarget, setDetailTarget] = useState<Printer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Printer | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    printersApi
      .list()
      .then((result) => {
        if (!cancelled) setPrinters(result.printers);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setPrinters([]);
        setError(describeFailure(cause, LOAD_ERROR));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  function refresh() {
    setReloadToken((token) => token + 1);
  }

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(printer: Printer) {
    setEditing(printer);
    setModalOpen(true);
  }

  async function runTest(printer: Printer) {
    setPendingKey(actionKey("test", printer.id));
    try {
      const result = await printersApi.test(printer.id, {});
      if (result.success) toast.success(result.message, `${printer.name} · ${result.ticket_bytes} bytes`);
      else toast.error("La impresora no confirmó el ticket", result.message);
      refresh();
    } catch (cause) {
      toast.error(
        "No se pudo imprimir la prueba",
        describeFailure(cause, "Revisá la conexión de la impresora e intentá de nuevo."),
      );
    } finally {
      setPendingKey(null);
    }
  }

  async function runProbe(printer: Printer) {
    setPendingKey(actionKey("probe", printer.id));
    try {
      const result = await printersApi.probe(printer.id);
      if (result.success) toast.success(result.message, result.hint);
      else toast.error("La sonda de codepage no encontró respuesta", result.message);
      refresh();
    } catch (cause) {
      toast.error(
        "No se pudo sondear la impresora",
        describeFailure(cause, "Verificá la dirección y el puerto configurados."),
      );
    } finally {
      setPendingKey(null);
    }
  }

  async function runSetDefault(printer: Printer) {
    setPendingKey(actionKey("default", printer.id));
    try {
      await printersApi.setDefault(printer.id, { role: printer.role });
      toast.success("Impresora predeterminada actualizada", printer.name);
      refresh();
    } catch (cause) {
      toast.error(
        "No se pudo marcar la impresora como predeterminada",
        describeFailure(cause, "Intentá de nuevo en unos segundos."),
      );
    } finally {
      setPendingKey(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;

    setDeleting(true);
    try {
      const result = await printersApi.remove(deleteTarget.id);
      toast.success(result.message, deleteTarget.name);
      setDeleteTarget(null);
      refresh();
    } catch (cause) {
      toast.error(
        "No se pudo eliminar la impresora",
        describeFailure(cause, "Intentá de nuevo en unos segundos."),
      );
    } finally {
      setDeleting(false);
    }
  }

  const panelPrinter =
    detailTarget === null
      ? null
      : (printers.find((printer) => printer.id === detailTarget.id) ?? detailTarget);

  const columns: Column<Printer>[] = [
    {
      key: "name",
      header: "Nombre",
      render: (row) => (
        <div className={styles.printerCell}>
          <span className={styles.printerName}>{row.name}</span>
          <span className={styles.printerAddress}>{describePrinterAddress(row)}</span>
        </div>
      ),
    },
    {
      key: "connection_type",
      header: "Conexión",
      render: (row) => <Badge tone="neutral">{CONNECTION_LABELS[row.connection_type]}</Badge>,
    },
    {
      key: "profile",
      header: "Perfil",
      render: (row) => <span className={styles.profile}>{PROFILE_LABELS[row.profile]}</span>,
    },
    {
      key: "is_default",
      header: "Predeterminada",
      render: (row) =>
        row.is_default ? (
          <Badge tone="primary">Predeterminada</Badge>
        ) : (
          <span className={styles.mutedValue}>—</span>
        ),
    },
    {
      key: "last_status",
      header: "Estado",
      render: (row) => (
        <Badge
          tone={STATUS_TONES[row.last_status]}
          className={row.last_status === "unknown" ? styles.mutedStatus : undefined}
        >
          {STATUS_LABELS[row.last_status]}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Acciones",
      align: "right",
      width: "204px",
      render: (row) => {
        const busy = pendingKey !== null;

        return (
          <span className={styles.actions}>
            <IconAction
              icon={ReceiptText}
              label={`Imprimir ticket de prueba en ${row.name}`}
              loading={pendingKey === actionKey("test", row.id)}
              disabled={busy && pendingKey !== actionKey("test", row.id)}
              onClick={() => {
                void runTest(row);
              }}
            />
            <IconAction
              icon={ScanSearch}
              label={`Sondear codepage de ${row.name}`}
              loading={pendingKey === actionKey("probe", row.id)}
              disabled={busy && pendingKey !== actionKey("probe", row.id)}
              onClick={() => {
                void runProbe(row);
              }}
            />
            <IconAction
              icon={Star}
              label={`Marcar ${row.name} como predeterminada`}
              loading={pendingKey === actionKey("default", row.id)}
              disabled={busy && pendingKey !== actionKey("default", row.id)}
              onClick={() => {
                void runSetDefault(row);
              }}
            />
            <IconAction
              icon={Pencil}
              label={`Editar ${row.name}`}
              disabled={busy}
              onClick={() => openEdit(row)}
            />
            <IconAction
              icon={Trash2}
              label={`Eliminar ${row.name}`}
              disabled={busy}
              danger
              onClick={() => setDeleteTarget(row)}
            />
          </span>
        );
      },
    },
  ];

  return (
    <section className={styles.section} aria-labelledby="settings-printers-title">
      <div className={styles.headingRow}>
        <div className={styles.heading}>
          <h2 className={styles.title} id="settings-printers-title">
            Impresoras
          </h2>
          <p className={styles.hint}>
            Configurá las impresoras ESC/POS de la sucursal, probá la conexión y elegí la predeterminada.
          </p>
        </div>
        <Button type="button" variant="primary" icon={Plus} onClick={openCreate}>
          Nueva impresora
        </Button>
      </div>

      <DataTable<Printer>
        columns={columns}
        rows={printers}
        rowKey={(row) => row.id}
        loading={loading}
        error={error ?? undefined}
        onRetry={refresh}
        onRowClick={(printer) => setDetailTarget(printer)}
        emptyIcon={PrinterIcon}
        emptyTitle="Sin impresoras"
        emptyMessage="Todavía no hay impresoras configuradas. Usá «Nueva impresora» para registrar la primera."
      />

      <PrinterPanel
        open={panelPrinter !== null}
        printer={panelPrinter}
        testing={panelPrinter !== null && pendingKey === actionKey("test", panelPrinter.id)}
        onClose={() => setDetailTarget(null)}
        onTest={(printer) => {
          void runTest(printer);
        }}
        onEdit={(printer) => {
          setDetailTarget(null);
          openEdit(printer);
        }}
      />

      <PrinterModal
        open={modalOpen}
        printer={editing}
        onClose={() => setModalOpen(false)}
        onSaved={refresh}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        tone="danger"
        title="Eliminar impresora"
        message={`¿Seguro que querés eliminar “${deleteTarget?.name ?? ""}”? Los tickets dejarán de enviarse a este destino.`}
        confirmLabel="Sí, eliminar"
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          void confirmDelete();
        }}
      />
    </section>
  );
}
