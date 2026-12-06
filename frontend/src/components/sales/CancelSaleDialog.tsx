/* Sale cancellation dialog: mandatory reason capture before calling the cancel
   endpoint, keeping the confirm action disabled while the reason is invalid. */

import { useEffect, useId, useState } from "react";
import type { FormEvent } from "react";
import { CircleAlert } from "lucide-react";
import { ApiError, salesApi } from "@/lib/api";
import type { Sale } from "@/lib/api";
import { Button, Modal, Textarea, useToast } from "@/components/ui";
import { shortSaleId } from "@/components/pos/SaleSummary";
import { formatCurrency } from "@/lib/utils/format";
import styles from "./CancelSaleDialog.module.css";

const MIN_REASON_LENGTH = 3;
const MAX_REASON_LENGTH = 300;

export interface CancelSaleDialogProps {
  open: boolean;
  sale: Sale | null;
  onClose(): void;
  onCancelled(sale: Sale): void;
}

export function CancelSaleDialog({ open, sale, onClose, onCancelled }: CancelSaleDialogProps) {
  const toast = useToast();
  const formId = useId();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setReason("");
    setError(null);
    setServerError(null);
    setSubmitting(false);
  }, [open, sale?.id]);

  const trimmed = reason.trim();
  const canSubmit = trimmed.length >= MIN_REASON_LENGTH;

  async function submit() {
    if (!sale || !canSubmit) return;

    setSubmitting(true);
    setServerError(null);

    try {
      const updated = await salesApi.cancel(sale.id, trimmed);
      toast.success("Venta anulada", `#${shortSaleId(sale.id)} · ${formatCurrency(sale.total)}`);
      onCancelled(updated);
      onClose();
    } catch (cause) {
      setServerError(
        ApiError.isApiError(cause) ? cause.message : "No se pudo anular la venta.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (trimmed.length === 0) {
      setError("Ingresá el motivo de la anulación.");
      return;
    }
    if (!canSubmit) {
      setError(`El motivo debe tener al menos ${MIN_REASON_LENGTH} caracteres.`);
      return;
    }
    void submit();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title="Anular venta"
      subtitle={
        sale
          ? `#${shortSaleId(sale.id)} · ${formatCurrency(sale.total)}. La anulación devuelve el stock y no se puede deshacer.`
          : undefined
      }
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="danger"
            form={formId}
            loading={submitting}
            disabled={!canSubmit}
          >
            Anular venta
          </Button>
        </>
      }
    >
      <form id={formId} className={styles.form} onSubmit={handleSubmit} noValidate>
        {serverError ? (
          <p className={styles.alert} role="alert">
            <CircleAlert size={16} className={styles.alertIcon} aria-hidden="true" />
            <span>{serverError}</span>
          </p>
        ) : null}

        <Textarea
          label="Motivo de la anulación *"
          rows={3}
          maxLength={MAX_REASON_LENGTH}
          autoComplete="off"
          placeholder="Devolución del cliente, error de cobro, medicamento equivocado…"
          value={reason}
          error={error ?? undefined}
          hint={`Entre ${MIN_REASON_LENGTH} y ${MAX_REASON_LENGTH} caracteres.`}
          onChange={(event) => {
            setReason(event.target.value);
            setError(null);
            setServerError(null);
          }}
        />
      </form>
    </Modal>
  );
}
