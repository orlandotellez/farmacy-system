/* Invoice cancellation dialog: mandatory reason capture required by the cancel
   endpoint, with the confirm action disabled until the reason is valid. */

import { useEffect, useId, useState } from "react";
import type { FormEvent } from "react";
import { CircleAlert } from "lucide-react";
import { ApiError, invoicesApi } from "@/lib/api";
import type { Invoice } from "@/lib/api";
import { Button, Modal, Textarea, useToast } from "@/components/ui";
import { formatCurrency } from "@/lib/utils/format";
import styles from "./CancelInvoiceDialog.module.css";

const MIN_REASON_LENGTH = 3;
const MAX_REASON_LENGTH = 300;

export interface CancelInvoiceDialogProps {
  open: boolean;
  invoice: Invoice | null;
  onClose(): void;
  onCancelled(): void;
}

export function CancelInvoiceDialog({ open, invoice, onClose, onCancelled }: CancelInvoiceDialogProps) {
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
  }, [open, invoice?.id]);

  const trimmed = reason.trim();
  const canSubmit = trimmed.length >= MIN_REASON_LENGTH;

  async function submit() {
    if (!invoice || !canSubmit) return;

    setSubmitting(true);
    setServerError(null);

    try {
      const cancelled = await invoicesApi.cancel(invoice.id, { reason: trimmed });
      toast.success("Factura anulada", cancelled.number);
      onCancelled();
      onClose();
    } catch (cause) {
      setServerError(
        ApiError.isApiError(cause) ? cause.message : "No se pudo anular la factura.",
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
      title="Anular factura"
      subtitle={
        invoice
          ? `${invoice.number} · ${formatCurrency(invoice.total)}. El comprobante queda anulado y no se puede revertir.`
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
            Anular factura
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
          placeholder="Error en los datos del cliente, devolución, duplicado…"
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
