/* Stock movement dialog: medicine picker, backend movement type, quantity,
   optional batch and note, validated against the inventory DTO. */

import { useEffect, useId, useState } from "react";
import type { FormEvent } from "react";
import { CircleAlert } from "lucide-react";
import { ApiError, batchesApi, inventoryApi } from "@/lib/api";
import type { Batch, InventoryMovementPayload, InventoryMovementType } from "@/lib/api";
import { Button, Input, Modal, Select, Textarea, useToast } from "@/components/ui";
import type { SelectOption } from "@/components/ui";
import { formatDate, formatNumber } from "@/lib/utils/format";
import { MedicinePicker } from "./MedicinePicker";
import { MOVEMENT_TYPE_OPTIONS, movementTypeLabel, toMovementType } from "./inventoryOptions";
import styles from "./MovementModal.module.css";

export interface MovementModalProps {
  open: boolean;
  onClose(): void;
  onSaved(): void;
  initialMedicine?: { id: string; name: string } | null;
}

interface MovementFormState {
  medicineId: string;
  movementType: InventoryMovementType;
  quantity: string;
  batchId: string;
  note: string;
}

interface FieldErrors {
  medicineId?: string;
  quantity?: string;
}

const EMPTY_FORM: MovementFormState = {
  medicineId: "",
  movementType: "entrada",
  quantity: "",
  batchId: "",
  note: "",
};

function parseNumber(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (normalized.length === 0) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function validateQuantity(type: InventoryMovementType, raw: string): string | undefined {
  const parsed = parseNumber(raw);
  if (parsed === null) return "Ingresá una cantidad.";
  if (!Number.isInteger(parsed)) return "La cantidad debe ser un número entero.";
  if (type === "ajuste") {
    if (parsed === 0) return "El ajuste no puede ser cero.";
    return undefined;
  }
  if (parsed <= 0) return "La cantidad debe ser mayor a 0.";
  return undefined;
}

function validate(form: MovementFormState): FieldErrors {
  const errors: FieldErrors = {};
  if (form.medicineId.length === 0) errors.medicineId = "Seleccioná un medicamento.";
  const quantityError = validateQuantity(form.movementType, form.quantity);
  if (quantityError) errors.quantity = quantityError;
  return errors;
}

export function MovementModal({ open, onClose, onSaved, initialMedicine }: MovementModalProps) {
  const formId = useId();
  const toast = useToast();
  const initialMedicineId = initialMedicine?.id ?? "";
  const initialMedicineName = initialMedicine?.name ?? "";

  const [form, setForm] = useState<MovementFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [batchesLoading, setBatchesLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({ ...EMPTY_FORM, medicineId: initialMedicineId });
    setErrors({});
    setServerError(null);
    setSaving(false);
  }, [open, initialMedicineId]);

  useEffect(() => {
    if (!open || form.medicineId.length === 0) {
      setBatches([]);
      return;
    }

    let cancelled = false;
    setBatchesLoading(true);

    batchesApi
      .list({ medicine_id: form.medicineId, limit: 100 })
      .then((result) => {
        if (!cancelled) setBatches(result.data);
      })
      .catch(() => {
        if (!cancelled) setBatches([]);
      })
      .finally(() => {
        if (!cancelled) setBatchesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, form.medicineId]);

  function update<K extends keyof MovementFormState>(field: K, value: MovementFormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
    setServerError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const quantity = parseNumber(form.quantity);
    if (quantity === null) return;

    setSaving(true);
    setServerError(null);

    const payload: InventoryMovementPayload = {
      medicine_id: form.medicineId,
      movement_type: form.movementType,
      quantity,
    };
    if (form.batchId.length > 0) payload.batch_id = form.batchId;
    const note = form.note.trim();
    if (note.length > 0) payload.note = note;

    try {
      await inventoryApi.create(payload);
      toast.success(
        "Movimiento registrado",
        `${movementTypeLabel(form.movementType)} de ${formatNumber(Math.abs(quantity))} unidades.`,
      );
      onSaved();
      onClose();
    } catch (cause) {
      setServerError(
        ApiError.isApiError(cause) ? cause.message : "No se pudo registrar el movimiento.",
      );
    } finally {
      setSaving(false);
    }
  }

  const batchOptions: SelectOption[] = [
    { value: "", label: "Sin lote" },
    ...batches.map((batch) => ({
      value: batch.id,
      label: `${batch.batch_number} · vence ${formatDate(batch.expiry_date)} · ${formatNumber(batch.quantity)} disp.`,
    })),
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title="Registrar movimiento"
      subtitle="Sumá o descontá unidades del stock y dejá el movimiento auditado."
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" form={formId} loading={saving}>
            Registrar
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

        <MedicinePicker
          label="Medicamento *"
          value={form.medicineId}
          initialLabel={initialMedicineName.length > 0 ? initialMedicineName : undefined}
          error={errors.medicineId}
          onChange={(value) => {
            setForm((current) => ({ ...current, medicineId: value, batchId: "" }));
            setErrors((current) => ({ ...current, medicineId: undefined }));
            setServerError(null);
          }}
        />

        <div className={styles.grid}>
          <Select
            label="Tipo de movimiento"
            options={MOVEMENT_TYPE_OPTIONS}
            value={form.movementType}
            onChange={(value) => update("movementType", toMovementType(value))}
          />
          <Input
            label="Cantidad *"
            type="number"
            step={1}
            inputMode="numeric"
            value={form.quantity}
            error={errors.quantity}
            hint={form.movementType === "ajuste" ? "Usá un valor negativo para descontar." : undefined}
            onChange={(event) => {
              update("quantity", event.target.value);
              setErrors((current) => ({ ...current, quantity: undefined }));
            }}
          />
        </div>

        <Select
          label="Lote"
          options={batchOptions}
          value={form.batchId}
          searchable
          placeholder={
            form.medicineId.length === 0
              ? "Elegí un medicamento primero"
              : batchesLoading
                ? "Buscando lotes…"
                : batches.length === 0
                  ? "Este medicamento no tiene lotes"
                  : "Seleccionar lote…"
          }
          disabled={form.medicineId.length === 0 || batches.length === 0}
          onChange={(value) => update("batchId", value)}
        />

        <Textarea
          label="Nota"
          rows={3}
          placeholder="Motivo del movimiento, referencia o aclaración…"
          value={form.note}
          onChange={(event) => update("note", event.target.value)}
        />
      </form>
    </Modal>
  );
}
