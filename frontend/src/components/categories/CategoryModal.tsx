/* Category create/edit dialog: validated name and description fields mapped
   onto the categories API with an inline server error alert. */

import { useEffect, useId, useState } from "react";
import type { FormEvent } from "react";
import { CircleAlert } from "lucide-react";
import { ApiError, categoriesApi } from "@/lib/api";
import type { Category, CategoryPayload } from "@/lib/api";
import { Button, Input, Modal, Textarea, useToast } from "@/components/ui";
import styles from "./CategoryModal.module.css";

export interface CategoryModalProps {
  open: boolean;
  category: Category | null;
  onClose(): void;
  onSaved(): void;
}

interface CategoryFormState {
  name: string;
  description: string;
}

type FieldErrors = Partial<Record<keyof CategoryFormState, string>>;

const EMPTY_FORM: CategoryFormState = {
  name: "",
  description: "",
};

function formFromCategory(category: Category): CategoryFormState {
  return {
    name: category.name,
    description: category.description ?? "",
  };
}

function validate(form: CategoryFormState): FieldErrors {
  const errors: FieldErrors = {};
  const name = form.name.trim();

  if (name.length === 0) {
    errors.name = "Ingresá el nombre de la categoría.";
  } else if (name.length < 2) {
    errors.name = "El nombre debe tener al menos 2 caracteres.";
  }

  return errors;
}

function buildPayload(form: CategoryFormState): CategoryPayload {
  const description = form.description.trim();
  return {
    name: form.name.trim(),
    description: description.length > 0 ? description : null,
  };
}

export function CategoryModal({ open, category, onClose, onSaved }: CategoryModalProps) {
  const formId = useId();
  const toast = useToast();

  const [form, setForm] = useState<CategoryFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(category ? formFromCategory(category) : { ...EMPTY_FORM });
    setErrors({});
    setServerError(null);
    setSaving(false);
  }, [open, category]);

  function updateText(field: keyof CategoryFormState, value: string) {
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
      if (category) await categoriesApi.update(category.id, payload);
      else await categoriesApi.create(payload);

      toast.success(category ? "Categoría actualizada" : "Categoría creada", form.name.trim());
      onSaved();
      onClose();
    } catch (cause) {
      setServerError(ApiError.isApiError(cause) ? cause.message : "No se pudo guardar la categoría.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={category ? "Editar categoría" : "Nueva categoría"}
      subtitle={
        category
          ? "Actualizá los datos de la categoría y guardá los cambios."
          : "Agrupá tus medicamentos por familia terapéutica."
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

        <Input
          label="Nombre *"
          value={form.name}
          error={errors.name}
          autoComplete="off"
          placeholder="Antibióticos"
          onChange={(event) => updateText("name", event.target.value)}
        />

        <Textarea
          label="Descripción"
          rows={4}
          value={form.description}
          error={errors.description}
          placeholder="Medicamentos para el tratamiento de infecciones bacterianas."
          onChange={(event) => updateText("description", event.target.value)}
        />
      </form>
    </Modal>
  );
}
