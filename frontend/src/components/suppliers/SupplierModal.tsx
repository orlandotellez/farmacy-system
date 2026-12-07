/* Supplier create/edit dialog: identification and contact sections, client-side
   validation and payload mapping against the suppliers API. */

import { useEffect, useId, useState } from "react";
import type { FormEvent } from "react";
import { CircleAlert } from "lucide-react";
import { ApiError, suppliersApi } from "@/lib/api";
import type { Supplier, SupplierPayload } from "@/lib/api";
import { Button, Input, Modal, Textarea, useToast } from "@/components/ui";
import styles from "./SupplierModal.module.css";

export interface SupplierModalProps {
  open: boolean;
  supplier: Supplier | null;
  onClose(): void;
  onSaved(): void;
}

interface SupplierFormState {
  name: string;
  company: string;
  ruc: string;
  contact_name: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
  is_active: boolean;
}

type TextField = Exclude<keyof SupplierFormState, "is_active">;

type FieldErrors = Partial<Record<keyof SupplierFormState, string>>;

const OPTIONAL_TEXT_FIELDS = ["company", "ruc", "contact_name", "email", "phone", "address", "notes"] as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMPTY_FORM: SupplierFormState = {
  name: "",
  company: "",
  ruc: "",
  contact_name: "",
  email: "",
  phone: "",
  address: "",
  notes: "",
  is_active: true,
};

function text(value: string | null | undefined): string {
  return value ?? "";
}

function formFromSupplier(supplier: Supplier): SupplierFormState {
  return {
    name: supplier.name,
    company: text(supplier.company),
    ruc: text(supplier.ruc),
    contact_name: text(supplier.contact_name),
    email: text(supplier.email),
    phone: text(supplier.phone),
    address: text(supplier.address),
    notes: text(supplier.notes),
    is_active: supplier.is_active,
  };
}

function validate(form: SupplierFormState): FieldErrors {
  const errors: FieldErrors = {};
  const name = form.name.trim();

  if (name.length === 0) {
    errors.name = "Ingresá el nombre del proveedor.";
  } else if (name.length < 2) {
    errors.name = "El nombre debe tener al menos 2 caracteres.";
  }

  const email = form.email.trim();
  if (email.length > 0 && !EMAIL_PATTERN.test(email)) {
    errors.email = "Ingresá un correo válido.";
  }

  return errors;
}

function buildPayload(form: SupplierFormState, editing: boolean): SupplierPayload {
  const payload: SupplierPayload = {
    name: form.name.trim(),
    is_active: form.is_active,
  };

  for (const field of OPTIONAL_TEXT_FIELDS) {
    const value = form[field].trim();
    if (value.length > 0) payload[field] = value;
    else if (editing) payload[field] = null;
  }

  return payload;
}

export function SupplierModal({ open, supplier, onClose, onSaved }: SupplierModalProps) {
  const formId = useId();
  const toast = useToast();

  const [form, setForm] = useState<SupplierFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(supplier ? formFromSupplier(supplier) : { ...EMPTY_FORM });
    setErrors({});
    setServerError(null);
    setSaving(false);
  }, [open, supplier]);

  function updateText(field: TextField, value: string) {
    setForm((current) => {
      const next = { ...current };
      next[field] = value;
      return next;
    });
    setErrors((current) => {
      const next = { ...current };
      next[field] = undefined;
      return next;
    });
    setServerError(null);
  }

  function updateActive(value: boolean) {
    setForm((current) => ({ ...current, is_active: value }));
    setServerError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setServerError(null);

    try {
      const payload = buildPayload(form, supplier !== null);
      if (supplier) await suppliersApi.update(supplier.id, payload);
      else await suppliersApi.create(payload);

      toast.success(supplier ? "Proveedor actualizado" : "Proveedor creado", form.name.trim());
      onSaved();
      onClose();
    } catch (cause) {
      setServerError(ApiError.isApiError(cause) ? cause.message : "No se pudo guardar el proveedor.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={supplier ? "Editar proveedor" : "Nuevo proveedor"}
      subtitle={
        supplier
          ? "Actualizá los datos del proveedor y guardá los cambios."
          : "Registrá los datos fiscales y de contacto del proveedor."
      }
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" form={formId} loading={saving}>
            Guardar
          </Button>
        </>
      }
    >
      <form id={formId} className={styles.form} onSubmit={(event) => void handleSubmit(event)} noValidate>
        {serverError ? (
          <p className={styles.alert} role="alert">
            <CircleAlert size={16} className={styles.alertIcon} aria-hidden="true" />
            <span>{serverError}</span>
          </p>
        ) : null}

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Identificación</h3>
          <div className={styles.grid}>
            <Input
              label="Nombre *"
              value={form.name}
              error={errors.name}
              autoComplete="off"
              placeholder="Distribuidora Farmacéutica Andina"
              onChange={(event) => updateText("name", event.target.value)}
            />
            <Input
              label="Empresa"
              value={form.company}
              error={errors.company}
              autoComplete="off"
              placeholder="Laboratorios Andina S.A."
              onChange={(event) => updateText("company", event.target.value)}
            />
            <Input
              label="RUC"
              value={form.ruc}
              error={errors.ruc}
              autoComplete="off"
              inputMode="numeric"
              placeholder="1790012345001"
              onChange={(event) => updateText("ruc", event.target.value)}
            />
          </div>
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Contacto</h3>
          <div className={styles.grid}>
            <Input
              label="Persona de contacto"
              value={form.contact_name}
              error={errors.contact_name}
              autoComplete="off"
              onChange={(event) => updateText("contact_name", event.target.value)}
            />
            <Input
              label="Correo"
              type="email"
              value={form.email}
              error={errors.email}
              autoComplete="off"
              placeholder="ventas@proveedor.ec"
              onChange={(event) => updateText("email", event.target.value)}
            />
            <Input
              label="Teléfono"
              type="tel"
              value={form.phone}
              error={errors.phone}
              autoComplete="off"
              placeholder="0991234567"
              onChange={(event) => updateText("phone", event.target.value)}
            />
            <Input
              label="Dirección"
              value={form.address}
              error={errors.address}
              autoComplete="off"
              onChange={(event) => updateText("address", event.target.value)}
            />
            <div className={styles.fullWidth}>
              <Textarea
                label="Notas"
                rows={3}
                value={form.notes}
                error={errors.notes}
                placeholder="Condiciones de pago, días de entrega, observaciones."
                onChange={(event) => updateText("notes", event.target.value)}
              />
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Estado</h3>
          <div className={styles.checkboxes}>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(event) => updateActive(event.target.checked)}
              />
              <span>Proveedor activo</span>
            </label>
          </div>
        </section>
      </form>
    </Modal>
  );
}
