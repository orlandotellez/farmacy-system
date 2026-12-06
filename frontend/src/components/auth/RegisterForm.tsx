/* Store registration panel: creates the pharmacy and its first administrator, then signs in. */

import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock, Mail, MapPin, Phone, Store, User } from "lucide-react";

import { Input } from "@/components/ui";
import { ApiError, authApi } from "@/lib/api";
import { useAuthStore } from "@/lib/auth/store";

import styles from "./AuthForm.module.css";

interface FormState {
  storeName: string;
  storeAddress: string;
  storePhone: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
}

const EMPTY: FormState = {
  storeName: "",
  storeAddress: "",
  storePhone: "",
  adminName: "",
  adminEmail: "",
  adminPassword: "",
};

export function RegisterForm({ onSwitch }: { onSwitch: () => void }) {
  const login = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const update = (key: keyof FormState) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm((previous) => ({ ...previous, [key]: event.target.value }));
  };

  const validate = (): boolean => {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (form.storeName.trim().length < 2) next.storeName = "El nombre debe tener al menos 2 caracteres";
    if (form.adminName.trim().length < 2) next.adminName = "El nombre debe tener al menos 2 caracteres";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.adminEmail.trim())) next.adminEmail = "El correo no tiene un formato válido";
    if (form.adminPassword.length < 8) next.adminPassword = "La contraseña debe tener al menos 8 caracteres";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      await authApi.registerStore({
        storeName: form.storeName.trim(),
        storeAddress: form.storeAddress.trim() || undefined,
        storePhone: form.storePhone.trim() || undefined,
        adminName: form.adminName.trim(),
        adminEmail: form.adminEmail.trim(),
        adminPassword: form.adminPassword,
      });
      await login(form.adminEmail.trim(), form.adminPassword);

      if (useAuthStore.getState().status === "authenticated") {
        navigate("/pos", { replace: true });
      } else {
        setFormError("La farmacia se creó, pero no pudimos iniciar sesión. Ingresá con tu correo y contraseña.");
      }
    } catch (error) {
      setFormError(
        error instanceof ApiError ? error.message : "No pudimos crear la farmacia. Intentá de nuevo.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <h1 className={styles.heading}>Registrar farmacia</h1>
      <p className={styles.subtitle}>Creá tu sucursal y la cuenta de administrador en un solo paso.</p>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {formError && (
          <div className={`${styles.alert} ${styles.alertError}`} role="alert">
            <AlertCircle size={16} />
            <span>{formError}</span>
          </div>
        )}

        <Input
          label="Nombre de la farmacia"
          name="storeName"
          placeholder="Farmacia San Rafael"
          icon={Store}
          value={form.storeName}
          error={errors.storeName}
          onChange={update("storeName")}
          autoFocus
        />

        <div className={styles.row}>
          <Input
            label="Dirección"
            name="storeAddress"
            placeholder="Av. Principal 123"
            icon={MapPin}
            value={form.storeAddress}
            onChange={update("storeAddress")}
          />
          <Input
            label="Teléfono"
            name="storePhone"
            placeholder="0999999999"
            icon={Phone}
            value={form.storePhone}
            onChange={update("storePhone")}
          />
        </div>

        <Input
          label="Nombre del administrador"
          name="adminName"
          placeholder="Ana Torres"
          icon={User}
          value={form.adminName}
          error={errors.adminName}
          onChange={update("adminName")}
        />

        <div className={styles.row}>
          <Input
            label="Correo del administrador"
            type="email"
            name="adminEmail"
            autoComplete="email"
            placeholder="admin@farmacia.com"
            icon={Mail}
            value={form.adminEmail}
            error={errors.adminEmail}
            onChange={update("adminEmail")}
          />

          <Input
            label="Contraseña"
            type={showPassword ? "text" : "password"}
            name="adminPassword"
            autoComplete="new-password"
            placeholder="••••••••"
            icon={Lock}
            value={form.adminPassword}
            error={errors.adminPassword}
            onChange={update("adminPassword")}
            trailing={
              <button
                type="button"
                className={styles.eyeButton}
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            }
          />
        </div>

        <button type="submit" className={styles.submit} disabled={submitting}>
          {submitting ? "Creando farmacia…" : "Crear farmacia y entrar"}
        </button>

        <p className={styles.hint}>
          <CheckCircle2 size={12} className={styles.hintIcon} />
          La cuenta creada recibe el rol de administrador sobre esta sucursal. Podés sumar el resto del equipo
          desde Usuarios.
        </p>
      </form>

      <p className={styles.footer}>
        ¿Ya tenés una farmacia registrada?
        <button type="button" className={styles.footerLink} onClick={onSwitch}>
          Iniciar sesión
        </button>
      </p>
    </>
  );
}
