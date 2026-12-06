/* Route guards: authentication redirect that preserves the attempted location and a styled role 403 page. */
import type { JSX, ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import type { Role } from "@/lib/api";
import { canAccess } from "@/lib/auth/roles";
import { useAuthStore } from "@/lib/auth/store";
import styles from "./guards.module.css";

export interface RequireAuthProps {
  children: ReactNode;
}

export interface RequireRoleProps {
  allowed: readonly Role[] | "all";
  children: ReactNode;
  fallback?: ReactNode;
}

export function RequireAuth({ children }: RequireAuthProps): JSX.Element | null {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const location = useLocation();

  if (status === "loading") return null;
  if (status === "anonymous" || !user) {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }

  return <>{children}</>;
}

export function RequireRole({ allowed, children, fallback }: RequireRoleProps): JSX.Element {
  const user = useAuthStore((state) => state.user);

  if (canAccess(user?.role, allowed)) return <>{children}</>;
  if (fallback !== undefined) return <>{fallback}</>;

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <span className={styles.code}>403</span>
        <h1 className={styles.title}>Acceso restringido</h1>
        <p className={styles.body}>
          Tu rol no tiene permiso para abrir esta sección. Si necesitas acceso, pide a un administrador que lo
          habilite.
        </p>
        <Link className={styles.link} to="/pos">
          Volver al punto de venta
        </Link>
      </div>
    </div>
  );
}
