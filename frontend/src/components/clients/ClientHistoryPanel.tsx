/* Client purchase history dialog: KPI tiles plus independently rendered recent
   sales, prescriptions and frequent products from the history aggregate. */

import { useCallback, useEffect, useState } from "react";
import { CalendarClock, Package, ReceiptText, ShoppingBag, Wallet } from "lucide-react";
import { ApiError, clientsApi } from "@/lib/api";
import type { Client, ClientHistoryEntry } from "@/lib/api";
import { Badge, Button, ErrorState, Modal, Spinner } from "@/components/ui";
import type { BadgeTone } from "@/components/ui";
import { formatCurrency, formatDate, formatNumber } from "@/lib/utils/format";
import styles from "./ClientHistoryPanel.module.css";

export interface ClientHistoryPanelProps {
  open: boolean;
  client: Client | null;
  onClose(): void;
}

const PRESCRIPTION_STATUS_LABELS: Record<string, string> = {
  pendiente: "Pendiente",
  validada: "Validada",
  expirada: "Expirada",
  anulada: "Anulada",
};

const PRESCRIPTION_STATUS_TONES: Record<string, BadgeTone> = {
  pendiente: "warning",
  validada: "success",
  expirada: "danger",
  anulada: "neutral",
};

const LOAD_ERROR = "No se pudo cargar el historial del cliente";

function statusLabel(status: string): string {
  return PRESCRIPTION_STATUS_LABELS[status] ?? status;
}

function statusTone(status: string): BadgeTone {
  return PRESCRIPTION_STATUS_TONES[status] ?? "neutral";
}

function describeVisits(count: number): string {
  return count === 1 ? "1 visita registrada" : `${formatNumber(count)} visitas registradas`;
}

export function ClientHistoryPanel({ open, client, onClose }: ClientHistoryPanelProps) {
  const [history, setHistory] = useState<ClientHistoryEntry | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!open || !client) {
      setHistory(null);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    clientsApi
      .getHistory(client.id)
      .then((entry) => {
        if (cancelled) return;
        setHistory(entry);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setHistory(null);
        setError(cause instanceof ApiError ? cause.message : LOAD_ERROR);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, client, reloadToken]);

  const retry = useCallback(() => setReloadToken((token) => token + 1), []);

  const name = history?.client.full_name ?? client?.full_name ?? "Historial del cliente";
  const subtitle = history
    ? `${describeVisits(history.visit_count)} · ${formatCurrency(history.total_spent)} en compras`
    : "Compras, recetas y productos frecuentes del cliente.";

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={name}
      subtitle={subtitle}
      footer={
        <Button type="button" variant="secondary" onClick={onClose}>
          Cerrar
        </Button>
      }
    >
      {loading ? (
        <div className={styles.loading}>
          <Spinner size={18} />
          <span>Cargando historial…</span>
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : history ? (
        <div className={styles.panel}>
          <div className={styles.kpis}>
            <div className={styles.kpi}>
              <span className={styles.kpiIcon} aria-hidden="true">
                <Wallet size={16} />
              </span>
              <span className={styles.kpiLabel}>Total gastado</span>
              <span className={styles.kpiValue}>{formatCurrency(history.total_spent)}</span>
            </div>
            <div className={styles.kpi}>
              <span className={styles.kpiIcon} aria-hidden="true">
                <ShoppingBag size={16} />
              </span>
              <span className={styles.kpiLabel}>Compras</span>
              <span className={styles.kpiValue}>{formatNumber(history.sales.length)}</span>
            </div>
            <div className={styles.kpi}>
              <span className={styles.kpiIcon} aria-hidden="true">
                <ReceiptText size={16} />
              </span>
              <span className={styles.kpiLabel}>Recetas</span>
              <span className={styles.kpiValue}>{formatNumber(history.prescriptions.length)}</span>
            </div>
          </div>

          <div className={styles.columns}>
            <section className={styles.section} aria-labelledby="history-sales">
              <h3 className={styles.sectionTitle} id="history-sales">
                <CalendarClock size={14} aria-hidden="true" />
                Compras recientes
              </h3>
              {history.sales.length === 0 ? (
                <p className={styles.sectionEmpty}>Este cliente todavía no registra compras.</p>
              ) : (
                <ul className={styles.list}>
                  {history.sales.map((sale) => (
                    <li key={sale.id} className={styles.listRow}>
                      <span className={styles.listPrimary}>{formatDate(sale.created_at)}</span>
                      <span className={styles.listAmount}>{formatCurrency(sale.total)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className={styles.section} aria-labelledby="history-prescriptions">
              <h3 className={styles.sectionTitle} id="history-prescriptions">
                <ReceiptText size={14} aria-hidden="true" />
                Recetas recientes
              </h3>
              {history.prescriptions.length === 0 ? (
                <p className={styles.sectionEmpty}>Este cliente todavía no tiene recetas registradas.</p>
              ) : (
                <ul className={styles.list}>
                  {history.prescriptions.map((prescription) => (
                    <li key={prescription.id} className={styles.listRow}>
                      <span className={styles.listPrimary}>{prescription.number}</span>
                      <Badge tone={statusTone(prescription.status)}>{statusLabel(prescription.status)}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className={styles.section} aria-labelledby="history-products">
            <h3 className={styles.sectionTitle} id="history-products">
              <Package size={14} aria-hidden="true" />
              Productos frecuentes
            </h3>
            {history.frequent_products.length === 0 ? (
              <p className={styles.sectionEmpty}>Todavía no hay productos recurrentes para este cliente.</p>
            ) : (
              <ul className={styles.list}>
                {history.frequent_products.map((product) => (
                  <li key={product.medicine_id} className={styles.listRow}>
                    <span className={styles.listPrimary}>{product.medicine_name}</span>
                    <span className={styles.listMeta}>{formatNumber(product.quantity)} uds.</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : (
        <p className={styles.sectionEmpty}>Seleccioná un cliente para ver su historial.</p>
      )}
    </Modal>
  );
}
