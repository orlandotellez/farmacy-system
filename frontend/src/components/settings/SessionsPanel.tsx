/* Active sessions panel: every open session of the signed-in user with its origin
   and a confirm-guarded revoke action. */

import { useEffect, useState } from "react";
import { LogOut, MonitorSmartphone } from "lucide-react";
import { ApiError, authApi } from "@/lib/api";
import type { AuthSession } from "@/lib/api";
import { Button, ConfirmDialog, DataTable, useToast } from "@/components/ui";
import type { Column } from "@/components/ui";
import { formatDateTime } from "@/lib/utils/format";
import styles from "./SessionsPanel.module.css";

const LOAD_ERROR = "No se pudieron cargar las sesiones";

function describeFailure(cause: unknown, fallback: string): string {
  return ApiError.isApiError(cause) ? cause.message : fallback;
}

export function SessionsPanel() {
  const toast = useToast();

  const [sessions, setSessions] = useState<AuthSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [revokeTarget, setRevokeTarget] = useState<AuthSession | null>(null);
  const [revoking, setRevoking] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    authApi
      .getSessions()
      .then((result) => {
        if (!cancelled) setSessions(result.sessions);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setSessions([]);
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

  async function confirmRevoke() {
    if (!revokeTarget) return;

    setRevoking(true);
    try {
      const result = await authApi.revokeSession(revokeTarget.id);
      toast.success(result.message, formatDateTime(revokeTarget.created_at));
      setRevokeTarget(null);
      refresh();
    } catch (cause) {
      toast.error(
        "No se pudo revocar la sesión",
        describeFailure(cause, "Intentá de nuevo en unos segundos."),
      );
    } finally {
      setRevoking(false);
    }
  }

  const columns: Column<AuthSession>[] = [
    {
      key: "created_at",
      header: "Iniciada",
      render: (row) => <span className={styles.timestamp}>{formatDateTime(row.created_at)}</span>,
    },
    {
      key: "ip_address",
      header: "IP",
      render: (row) =>
        row.ip_address ? (
          <span className={styles.address}>{row.ip_address}</span>
        ) : (
          <span className={styles.mutedValue}>Sin registro</span>
        ),
    },
    {
      key: "user_agent",
      header: "Dispositivo",
      render: (row) =>
        row.user_agent ? (
          <span className={styles.agent} title={row.user_agent}>
            {row.user_agent}
          </span>
        ) : (
          <span className={styles.mutedValue}>Sin registro</span>
        ),
    },
    {
      key: "actions",
      header: "Acciones",
      align: "right",
      width: "72px",
      render: (row) => (
        <span className={styles.actions}>
          <span className={styles.actionSlot} title="Revocar sesión">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Revocar la sesión iniciada el ${formatDateTime(row.created_at)}`}
              onClick={() => setRevokeTarget(row)}
            >
              <LogOut size={16} className={styles.revokeIcon} aria-hidden="true" />
            </Button>
          </span>
        </span>
      ),
    },
  ];

  return (
    <section className={styles.section} aria-labelledby="settings-sessions-title">
      <div className={styles.heading}>
        <h2 className={styles.title} id="settings-sessions-title">
          Sesiones activas
        </h2>
        <p className={styles.hint}>
          Sesiones abiertas con tu cuenta. Revocá las que no reconozcas para cerrar el acceso.
        </p>
      </div>

      <DataTable<AuthSession>
        columns={columns}
        rows={sessions}
        rowKey={(row) => row.id}
        loading={loading}
        error={error ?? undefined}
        onRetry={refresh}
        emptyIcon={MonitorSmartphone}
        emptyTitle="Sin sesiones activas"
        emptyMessage="No hay sesiones abiertas para esta cuenta."
      />

      <ConfirmDialog
        open={revokeTarget !== null}
        tone="danger"
        title="Revocar sesión"
        message={`¿Seguro que querés revocar la sesión iniciada el ${formatDateTime(revokeTarget?.created_at ?? null)}? Ese dispositivo tendrá que iniciar sesión otra vez.`}
        confirmLabel="Sí, revocar"
        loading={revoking}
        onClose={() => setRevokeTarget(null)}
        onConfirm={() => {
          void confirmRevoke();
        }}
      />
    </section>
  );
}
