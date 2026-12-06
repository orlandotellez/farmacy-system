/* User create/edit dialog: staff identification, role and credentials, with the
   password required on create and optional on edit. */

import { useEffect, useId, useState } from "react";
import type { FormEvent } from "react";
import { CircleAlert } from "lucide-react";
import { ApiError, usersApi } from "@/lib/api";
import type { Role, User, UserPayload, UserUpdatePayload } from "@/lib/api";
import { Button, Input, Modal, Select, useToast } from "@/components/ui";
import type { SelectOption } from "@/components/ui";
import { ROLE_LABELS } from "@/lib/auth/roles";
import styles from "./UserModal.module.css";

export interface UserModalProps {
  open: boolean;
  user: User | null;
  onClose(): void;
  onSaved(): void;
}

interface UserFormState {
  name: string;
  email: string;
  password: string;
  role: Role;
  phone: string;
}

type TextField = "name" | "email" | "password" | "phone";

type FieldErrors = Partial<Record<TextField, string>>;

const ROLES: Role[] = ["admin", "farmaceutico", "cajero", "bodeguero"];

const ROLE_OPTIONS: SelectOption[] = ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role] }));

const EMPTY_FORM: UserFormState = {
  name: "",
  email: "",
  password: "",
  role: "cajero",
  phone: "",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

function toRole(value: string): Role {
  return ROLES.find((role) => role === value) ?? "cajero";
}

function formFromUser(user: User): UserFormState {
  return {
    name: user.name,
    email: user.email,
    password: "",
    role: user.role,
    phone: user.phone ?? "",
  };
}

function validate(form: UserFormState): FieldErrors {
  const errors: FieldErrors = {};
  const name = form.name.trim();
  const email = form.email.trim();

  if (name.length === 0) {
    errors.name = "Ingresá el nombre del usuario.";
  } else if (name.length < 2) {
    errors.name = "El nombre debe tener al menos 2 caracteres.";
  }

  if (email.length === 0) {
    errors.email = "Ingresá el correo electrónico.";
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Ingresá un correo electrónico válido.";
  }

  if (form.password.length === 0) {
    errors.password = "Ingresá una contraseña para el usuario.";
  } else if (form.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }

  return errors;
}

function buildCreatePayload(form: UserFormState): UserPayload {
  const payload: UserPayload = {
    name: form.name.trim(),
    email: form.email.trim(),
    password: form.password,
    role: form.role,
  };

  const phone = form.phone.trim();
  if (phone.length > 0) payload.phone = phone;

  return payload;
}

function buildUpdatePayload(form: UserFormState): UserUpdatePayload {
  const phone = form.phone.trim();

  return {
    name: form.name.trim(),
    email: form.email.trim(),
    role: form.role,
    phone: phone.length > 0 ? phone : null,
  };
}

export function UserModal({ open, user, onClose, onSaved }: UserModalProps) {
  const formId = useId();
  const toast = useToast();

  const [form, setForm] = useState<UserFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(user ? formFromUser(user) : { ...EMPTY_FORM });
    setErrors({});
    setServerError(null);
    setSaving(false);
  }, [open, user]);

  function updateText(field: TextField, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setServerError(null);
  }

  function updateRole(value: string) {
    setForm((current) => ({ ...current, role: toRole(value) }));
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
      if (user) await usersApi.update(user.id, buildUpdatePayload(form));
      else await usersApi.create(buildCreatePayload(form));

      toast.success(
        user ? "Usuario actualizado" : "Usuario creado",
        `${form.name.trim()} · ${ROLE_LABELS[form.role]}`,
      );
      onSaved();
      onClose();
    } catch (cause) {
      setServerError(ApiError.isApiError(cause) ? cause.message : "No se pudo guardar el usuario.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={user ? "Editar usuario" : "Nuevo usuario"}
      subtitle={
        user
          ? "Actualizá los datos del usuario y guardá los cambios."
          : "Completá los datos para sumar una cuenta al equipo de la sucursal."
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
              autoComplete="name"
              placeholder="Ana Torres"
              onChange={(event) => updateText("name", event.target.value)}
            />
            <Input
              label="Correo electrónico *"
              type="email"
              value={form.email}
              error={errors.email}
              autoComplete="email"
              placeholder="ana@farmacia.ec"
              onChange={(event) => updateText("email", event.target.value)}
            />
            <Input
              label="Teléfono"
              type="tel"
              value={form.phone}
              error={errors.phone}
              autoComplete="tel"
              placeholder="099 123 4567"
              onChange={(event) => updateText("phone", event.target.value)}
            />
            <Select
              label="Rol"
              options={ROLE_OPTIONS}
              value={form.role}
              onChange={updateRole}
            />
          </div>
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Acceso</h3>
          <div className={styles.grid}>
            <Input
              label={user ? "Contraseña" : "Contraseña *"}
              type="password"
              value={form.password}
              error={errors.password}
              disabled={user !== null}
              hint={
                user
                  ? "La contraseña no se puede cambiar desde este panel: el backend todavía no expone esa actualización."
                  : `Mínimo ${MIN_PASSWORD_LENGTH} caracteres.`
              }
              autoComplete="new-password"
              onChange={(event) => updateText("password", event.target.value)}
            />
          </div>
        </section>
      </form>
    </Modal>
  );
}
