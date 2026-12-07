/* Reception dialog: one line per ordered item with the received quantity capped
   at the pending amount, plus the batch number and expiry the backend demands. */

import { useEffect, useId, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { CircleAlert } from "lucide-react";
import { ApiError, purchasesApi } from "@/lib/api";
import type { Purchase, ReceiveBatchPayload, ReceivePurchasePayload } from "@/lib/api";
import { Badge, Button, Input, Modal, useToast } from "@/components/ui";
import { formatDate, formatNumber } from "@/lib/utils/format";
import styles from "./ReceivePurchaseModal.module.css";

export interface ReceivePurchaseModalProps {
  open: boolean;
  purchase: Purchase | null;
  onClose(): void;
  onReceived(): void;
}

interface LineDraft {
  quantity: string;
  batchNumber: string;
  expiryDate: string;
}

interface LineErrors {
  quantity?: string;
  batchNumber?: string;
  expiryDate?: string;
}

function parseNumber(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (normalized.length === 0) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function pendingOf(item: Purchase["items"][number]): number {
  return Math.max(item.quantity - item.received, 0);
}

function initialLines(purchase: Purchase): Record<string, LineDraft> {
  const lines: Record<string, LineDraft> = {};
  for (const item of purchase.items) {
    lines[item.id] = {
      quantity: String(pendingOf(item)),
      batchNumber: "",
      expiryDate: "",
    };
  }
  return lines;
}

function isFutureDate(value: string): boolean {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.getTime() > Date.now();
}

export function ReceivePurchaseModal({
  open,
  purchase,
  onClose,
  onReceived,
}: ReceivePurchaseModalProps) {
  const formId = useId();
  const toast = useToast();

  const [lines, setLines] = useState<Record<string, LineDraft>>({});
  const [errors, setErrors] = useState<Record<string, LineErrors>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !purchase) return;
    setLines(initialLines(purchase));
    setErrors({});
    setServerError(null);
    setSaving(false);
  }, [open, purchase]);

  const totalUnits = useMemo(() => {
    if (!purchase) return 0;
    return purchase.items.reduce((sum, item) => {
      const draft = lines[item.id];
      if (!draft) return sum;
      const quantity = parseNumber(draft.quantity);
      if (quantity === null || quantity <= 0) return sum;
      return sum + quantity;
    }, 0);
  }, [purchase, lines]);

  function updateLine(id: string, patch: Partial<LineDraft>) {
    setLines((current) => {
      const base = current[id] ?? { quantity: "", batchNumber: "", expiryDate: "" };
      return { ...current, [id]: { ...base, ...patch } };
    });
    setErrors((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    setServerError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!purchase) return;

    const nextErrors: Record<string, LineErrors> = {};
    const batches: ReceiveBatchPayload[] = [];

    for (const item of purchase.items) {
      const pending = pendingOf(item);
      if (pending === 0) continue;

      const draft = lines[item.id] ?? { quantity: "", batchNumber: "", expiryDate: "" };
      const quantity = parseNumber(draft.quantity);
      const lineErrors: LineErrors = {};

      if (quantity === null || !Number.isInteger(quantity) || quantity < 0) {
        lineErrors.quantity = "Ingresá un entero mayor o igual a 0.";
      } else if (quantity > pending) {
        lineErrors.quantity = `No puede superar el pendiente (${formatNumber(pending)}).`;
      }
      if (quantity === null || quantity <= 0) {
        if (Object.keys(lineErrors).length > 0) nextErrors[item.id] = lineErrors;
        continue;
      }

      if (draft.batchNumber.trim().length === 0) {
        lineErrors.batchNumber = "Ingresá el número de lote.";
      }
      if (draft.expiryDate.trim().length === 0) {
        lineErrors.expiryDate = "Ingresá la fecha de vencimiento.";
      } else if (!isFutureDate(draft.expiryDate)) {
        lineErrors.expiryDate = "Usá una fecha posterior a hoy.";
      }

      if (Object.keys(lineErrors).length > 0) {
        nextErrors[item.id] = lineErrors;
        continue;
      }

      batches.push({
        batch_number: draft.batchNumber.trim(),
        medicine_id: item.medicine_id,
        expiry_date: draft.expiryDate,
        quantity,
      });
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    if (batches.length === 0) {
      setServerError("Ingresá al menos una cantidad a recibir.");
      return;
    }

    const payload: ReceivePurchasePayload = { batches };

    setSaving(true);
    setServerError(null);

    try {
      await purchasesApi.receive(purchase.id, payload);
      toast.success("Recepción registrada", "Los lotes se crearon y el stock se actualizó.");
      onReceived();
      onClose();
    } catch (cause) {
      setServerError(ApiError.isApiError(cause) ? cause.message : "No se pudo recibir la orden.");
    } finally {
      setSaving(false);
    }
  }

  if (!purchase) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Recibir orden de compra"
      subtitle={`Orden ${purchase.number} · ${formatNumber(totalUnits)} unidades a ingresar`}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" form={formId} loading={saving}>
            Recibir
          </Button>
        </>
      }
    >
      <form
        id={formId}
        className={styles.form}
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
      >
        {serverError ? (
          <p className={styles.alert} role="alert">
            <CircleAlert size={16} className={styles.alertIcon} aria-hidden="true" />
            <span>{serverError}</span>
          </p>
        ) : null}

        {purchase.items.map((item) => {
          const pending = pendingOf(item);
          const draft = lines[item.id] ?? { quantity: "", batchNumber: "", expiryDate: "" };
          const lineErrors = errors[item.id];

          return (
            <div key={item.id} className={styles.itemCard}>
              <div className={styles.itemHeader}>
                <span className={styles.itemTitle}>{item.medicine_name}</span>
                {pending === 0 ? (
                  <Badge tone="success">Completado</Badge>
                ) : (
                  <Badge tone="primary">Pendiente {formatNumber(pending)}</Badge>
                )}
              </div>

              <p className={styles.itemMeta}>
                Pedido {formatNumber(item.quantity)} · Recibido {formatNumber(item.received)} · Esperada{" "}
                {formatDate(purchase.expected_date)}
              </p>

              {pending > 0 ? (
                <div className={styles.itemFields}>
                  <Input
                    label="Recibido *"
                    type="number"
                    min={0}
                    max={pending}
                    step={1}
                    inputMode="numeric"
                    value={draft.quantity}
                    error={lineErrors?.quantity}
                    onChange={(event) => updateLine(item.id, { quantity: event.target.value })}
                  />
                  <Input
                    label="Lote *"
                    autoComplete="off"
                    placeholder="L-0001"
                    value={draft.batchNumber}
                    error={lineErrors?.batchNumber}
                    onChange={(event) => updateLine(item.id, { batchNumber: event.target.value })}
                  />
                  <Input
                    label="Vencimiento *"
                    type="date"
                    value={draft.expiryDate}
                    error={lineErrors?.expiryDate}
                    onChange={(event) => updateLine(item.id, { expiryDate: event.target.value })}
                  />
                </div>
              ) : null}
            </div>
          );
        })}
      </form>
    </Modal>
  );
}
