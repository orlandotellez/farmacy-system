/* Authentication screen: full-viewport branded panel beside the sign-in form. */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Boxes, ClipboardCheck, ScanBarcode, ShieldCheck } from "lucide-react";

import { LoginForm } from "@/components/auth/LoginForm";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useAuthStore } from "@/lib/auth/store";

import styles from "./Auth.module.css";

type Mode = "login" | "register";

const FEATURES = [
  { icon: ScanBarcode, label: "Ventas rápidas con escáner y búsqueda" },
  { icon: Boxes, label: "Control de stock, lotes y vencimientos" },
  { icon: ClipboardCheck, label: "Recetas validadas y trazabilidad" },
  { icon: ShieldCheck, label: "Control de acceso por roles" },
];

export function Auth() {
  const status = useAuthStore((state) => state.status);
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("login");

  useEffect(() => {
    if (status === "authenticated") navigate("/pos", { replace: true });
  }, [status, navigate]);

  return (
    <div className={styles.page}>
      <div className={styles.themeSlot}>
        <ThemeToggle />
      </div>

      <div className={styles.shell}>
        <section className={styles.brand} aria-hidden="true">
          <span className={styles.circleHuge} />
          <span className={styles.circleLarge} />
          <span className={styles.circleSmall} />

          <div className={styles.brandHead}>
            <span className={styles.brandMark}>
              <Logo size={36} />
            </span>
            <span className={styles.brandName}>Farmacia</span>
          </div>

          <div className={styles.brandBody}>
            <h2 className={styles.brandTitle}>
              {mode === "login" ? "Bienvenido de nuevo." : "Empezá tu farmacia."}
            </h2>
            <p className={styles.brandSubtitle}>Sistema de punto de venta e inventario</p>
          </div>

          <ul className={styles.featureList}>
            {FEATURES.map((feature) => (
              <li key={feature.label} className={styles.feature}>
                <span className={styles.featureIcon}>
                  <feature.icon size={18} />
                </span>
                <span className={styles.featureLabel}>{feature.label}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.formPanel}>
          <div className={styles.formInner}>
            {mode === "login" ? (
              <LoginForm onSwitch={() => setMode("register")} />
            ) : (
              <RegisterForm onSwitch={() => setMode("login")} />
            )}
          </div>
        </section>
      </div>

      <span className={styles.version}>v0.1.0</span>
    </div>
  );
}
