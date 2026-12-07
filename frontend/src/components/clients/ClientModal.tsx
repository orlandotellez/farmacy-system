/* Client create/edit dialog: identification, contact and clinical sections with
   a frequent-customer flag, validated against the clients DTO shape. */

import { useEffect, useId, useState } from "react";
import type { FormEvent } from "react";
import { CircleAlert } from "lucide-react";
import { ApiError, clientsApi } from "@/lib/api";
import type { Client, ClientPayload } from "@/lib/api";
import { Button, Input, Modal, Select, Textarea, useToast } from "@/components/ui";
import type { SelectOption } from "@/components/ui";
import styles from "./ClientModal.module.css";

export interface ClientModalProps {
  open: boolean;
  client: Client | null;
  onClose(): void;
  onSaved(): void;
}

type DocumentType = NonNullable<ClientPayload["document_type"]>;

interface ClientFormState {
  full_name: string;
  document_type: string;
  document_number: string;
  birth_date: string;
  sex: string;
  phone: string;
  email: string;
  address: string;
  allergies: string;
  chronic_diseases: string;
  observations: string;
  is_frequent: boolean;
}

type TextField = Exclude<keyof ClientFormState, "is_frequent">;

type FieldErrors = Partial<Record<keyof ClientFormState, string>>;

const DOCUMENT_TYPES: DocumentType[] = ["cedula", "ruc", "pasaporte", "otro"];

const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  cedula: "Cédula",
  ruc: "RUC",
  pasaporte: "Pasaporte",
  otro: "Otro",
};

const DOCUMENT_TYPE_OPTIONS: SelectOption[] = [
  { value: "", label: "Sin especificar" },
  ...DOCUMENT_TYPES.map((documentType) => ({
    value: documentType,
    label: DOCUMENT_TYPE_LABELS[documentType],
  })),
];

const OPTIONAL_TEXT_FIELDS = [
  "document_number",
  "sex",
  "phone",
  "address",
  "allergies",
  "chronic_diseases",
  "observations",
] as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMPTY_FORM: ClientFormState = {
  full_name: "",
  document_type: "",
  document_number: "",
  birth_date: "",
  sex: "",
  phone: "",
  email: "",
  address: "",
  allergies: "",
  chronic_diseases: "",
  observations: "",
  is_frequent: false,
};

function text(value: string | null | undefined): string {
  return value ?? "";
}

function toDocumentType(value: string): DocumentType | null {
  return DOCUMENT_TYPES.find((documentType) => documentType === value) ?? null;
}

function toDateInput(value: string | null | undefined): string {
  if (!value) return "";
  return value.slice(0, 10);
}

function formFromClient(client: Client): ClientFormState {
  return {
    full_name: client.full_name,
    document_type: toDocumentType(client.document_type) ?? "",
    document_number: text(client.document_number),
    birth_date: toDateInput(client.birth_date),
    sex: text(client.sex),
    phone: text(client.phone),
    email: text(client.email),
    address: text(client.address),
    allergies: text(client.allergies),
    chronic_diseases: text(client.chronic_diseases),
    observations: text(client.observations),
    is_frequent: client.is_frequent,
  };
}

function validate(form: ClientFormState): FieldErrors {
  const errors: FieldErrors = {};
  const name = form.full_name.trim();

  if (name.length === 0) {
    errors.full_name = "Ingresá el nombre completo del cliente.";
  } else if (name.length < 2) {
    errors.full_name = "El nombre completo debe tener al menos 2 caracteres.";
  }

  const email = form.email.trim();
  if (email.length > 0 && !EMAIL_PATTERN.test(email)) {
    errors.email = "Ingresá un correo válido, por ejemplo nombre@dominio.com.";
  }

  return errors;
}

function buildPayload(form: ClientFormState): ClientPayload {
  const payload: ClientPayload = {
    full_name: form.full_name.trim(),
    is_frequent: form.is_frequent,
  };

  for (const field of OPTIONAL_TEXT_FIELDS) {
    const value = form[field].trim();
    if (value.length > 0) payload[field] = value;
  }

  const email = form.email.trim();
  if (email.length > 0) payload.email = email;

  if (form.birth_date.length > 0) payload.birth_date = form.birth_date;

  const documentType = toDocumentType(form.document_type);
  if (documentType) payload.document_type = documentType;

  return payload;
}

export function ClientModal({ open, client, onClose, onSaved }: ClientModalProps) {
  const formId = useId();
  const toast = useToast();

  const [form, setForm] = useState<ClientFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(client ? formFromClient(client) : { ...EMPTY_FORM });
    setErrors({});
    setServerError(null);
    setSaving(false);
  }, [open, client]);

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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    setServerError(null);

    try {
      const payload = buildPayload(form);
      if (client) await clientsApi.update(client.id, payload);
      else await clientsApi.create(payload);

      toast.success(
        client ? "Cliente actualizado" : "Cliente creado",
        form.full_name.trim(),
      );
      onSaved();
      onClose();
    } catch (cause) {
      setServerError(
        ApiError.isApiError(cause) ? cause.message : "No se pudo guardar el cliente.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={client ? "Editar cliente" : "Nuevo cliente"}
      subtitle={
        client
          ? "Actualizá los datos del cliente y guardá los cambios."
          : "Completá la ficha del cliente para registrarlo y asociarle ventas y recetas."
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
              label="Nombre completo *"
              value={form.full_name}
              error={errors.full_name}
              autoComplete="off"
              onChange={(event) => updateText("full_name", event.target.value)}
            />
            <Select
              label="Tipo de documento"
              options={DOCUMENT_TYPE_OPTIONS}
              value={form.document_type}
              onChange={(value) => updateText("document_type", value)}
            />
            <Input
              label="Número de documento"
              value={form.document_number}
              error={errors.document_number}
              autoComplete="off"
              onChange={(event) => updateText("document_number", event.target.value)}
            />
            <Input
              label="Fecha de nacimiento"
              type="date"
              value={form.birth_date}
              error={errors.birth_date}
              onChange={(event) => updateText("birth_date", event.target.value)}
            />
            <Input
              label="Sexo"
              value={form.sex}
              error={errors.sex}
              autoComplete="off"
              placeholder="Femenino, masculino, otro"
              onChange={(event) => updateText("sex", event.target.value)}
            />
          </div>
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Contacto</h3>
          <div className={styles.grid}>
            <Input
              label="Teléfono"
              type="tel"
              value={form.phone}
              error={errors.phone}
              autoComplete="off"
              placeholder="0999999999"
              onChange={(event) => updateText("phone", event.target.value)}
            />
            <Input
              label="Correo electrónico"
              type="email"
              value={form.email}
              error={errors.email}
              autoComplete="off"
              placeholder="nombre@dominio.com"
              onChange={(event) => updateText("email", event.target.value)}
            />
            <Input
              label="Dirección"
              value={form.address}
              error={errors.address}
              autoComplete="off"
              onChange={(event) => updateText("address", event.target.value)}
            />
          </div>
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Clínico</h3>
          <div className={styles.stacked}>
            <Textarea
              label="Alergias"
              rows={2}
              value={form.allergies}
              error={errors.allergies}
              placeholder="Penicilina, látex…"
              onChange={(event) => updateText("allergies", event.target.value)}
            />
            <Textarea
              label="Enfermedades crónicas"
              rows={2}
              value={form.chronic_diseases}
              error={errors.chronic_diseases}
              placeholder="Hipertensión, diabetes…"
              onChange={(event) => updateText("chronic_diseases", event.target.value)}
            />
            <Textarea
              label="Observaciones"
              rows={3}
              value={form.observations}
              error={errors.observations}
              placeholder="Notas de atención, preferencias o indicaciones del médico."
              onChange={(event) => updateText("observations", event.target.value)}
            />
          </div>
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Indicadores</h3>
          <div className={styles.checkboxes}>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={form.is_frequent}
                onChange={(event) => {
                  const value = event.target.checked;
                  setForm((current) => ({ ...current, is_frequent: value }));
                  setServerError(null);
                }}
              />
              <span>Cliente frecuente</span>
            </label>
          </div>
        </section>
      </form>
    </Modal>
  );
}
