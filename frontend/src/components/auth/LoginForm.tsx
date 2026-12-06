/* Sign-in panel: email and password with inline validation against the auth store. */

import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, Eye, EyeOff, Lock, Mail } from "lucide-react";

import { Input } from "@/components/ui";
import { useAuthStore } from "@/lib/auth/store";

import styles from "./AuthForm.module.css";

interface LocationState {
  from?: { pathname?: string };
}

export function LoginForm({ onSwitch }: { onSwitch: () => void }) {
  const login = useAuthStore((state) => state.login);
  const storeError = useAuthStore((state) => state.error);
  const clearError = useAuthStore((state) => state.clearError);
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const validate = (): boolean => {
    const next: { email?: string; password?: string } = {};
    if (!email.trim()) next.email = "Ingresá tu correo electrónico";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "El correo no tiene un formato válido";
    if (!password) next.password = "Ingresá tu contraseña";
    else if (password.length < 8) next.password = "La contraseña debe tener al menos 8 caracteres";
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearError();
    if (!validate()) return;

    setSubmitting(true);
    try {
      await login(email.trim(), password);
    } finally {
      if (useAuthStore.getState().status === "authenticated") {
        const from = (location.state as LocationState | null)?.from?.pathname ?? "/pos";
        navigate(from, { replace: true });
      } else {
        setSubmitting(false);
      }
    }
  };

  return (
    <>
      <h1 className={styles.heading}>Iniciar sesión</h1>
      <p className={styles.subtitle}>Accedé con tu cuenta para operar la farmacia.</p>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {storeError && (
          <div className={`${styles.alert} ${styles.alertError}`} role="alert">
            <AlertCircle size={16} />
            <span>{storeError}</span>
          </div>
        )}

        <Input
          label="Correo electrónico"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="usuario@farmacia.com"
          icon={Mail}
          value={email}
          error={fieldErrors.email}
          onChange={(event) => setEmail(event.target.value)}
          autoFocus
        />

        <Input
          label="Contraseña"
          type={showPassword ? "text" : "password"}
          name="password"
          autoComplete="current-password"
          placeholder="••••••••"
          icon={Lock}
          value={password}
          error={fieldErrors.password}
          onChange={(event) => setPassword(event.target.value)}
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

        <button type="submit" className={styles.submit} disabled={submitting}>
          {submitting ? "Ingresando…" : "Ingresar al sistema"}
        </button>
      </form>

      <p className={styles.footer}>
        ¿Todavía no tenés cuenta?
        <button type="button" className={styles.footerLink} onClick={onSwitch}>
          Registrá tu farmacia
        </button>
      </p>
    </>
  );
}
