/* Authentication screen: branded gradient panel beside a split sign-in and registration form. */

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Boxes, ClipboardCheck, ScanBarcode } from "lucide-react";

import { LoginForm } from "@/components/auth/LoginForm";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useAuthStore } from "@/lib/auth/store";

import styles from "./Auth.module.css";

type Mode = "login" | "register";

const FEATURES = [
  { icon: ScanBarcode, title: "Cobro en segundos", description: "Escaneá el código de barras y cerra la venta sin salir del mostrador." },
  { icon: Boxes, title: "Stock bajo control", description: "Lotes, vencimientos y alertas de reposición siempre a la vista." },
  { icon: ClipboardCheck, title: "Recetas trazables", description: "Validá recetas y registrá cada dispensación con responsable." },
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
          <span className={styles.circleLarge} />
          <span className={styles.circleSmall} />

          <div className={styles.brandHead}>
            <span className={styles.brandMark}>
              <Logo size={38} />
            </span>
            <span className={styles.brandWord}>
              <span className={styles.brandName}>Farmacia</span>
              <span className={styles.brandTag}>Gestión de mostrador</span>
            </span>
          </div>

          <div className={styles.brandBody}>
            <h2 className={styles.brandTitle}>Todo tu mostrador, en un solo lugar.</h2>
            <p className={styles.brandSubtitle}>
              Ventas, inventario, recetas y reportes de tu sucursal, con la velocidad de un punto de venta
              pensado para farmacias.
            </p>
          </div>

          <ul className={styles.featureList}>
            {FEATURES.map((feature) => (
              <li key={feature.title} className={styles.feature}>
                <span className={styles.featureIcon}>
                  <feature.icon size={18} />
                </span>
                <span className={styles.featureText}>
                  <span className={styles.featureTitle}>{feature.title}</span>
                  <span className={styles.featureDescription}>{feature.description}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.formPanel}>
          <div className={styles.tabs} role="tablist" aria-label="Acceso">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={mode === "login" ? `${styles.tab} ${styles.tabActive}` : styles.tab}
              onClick={() => setMode("login")}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              className={mode === "register" ? `${styles.tab} ${styles.tabActive}` : styles.tab}
              onClick={() => setMode("register")}
            >
              Registrar farmacia
            </button>
          </div>

          {mode === "login" ? (
            <LoginForm onSwitch={() => setMode("register")} />
          ) : (
            <RegisterForm onSwitch={() => setMode("login")} />
          )}
        </section>
      </div>

      <span className={styles.version}>v0.1.0</span>
    </div>
  );
}
