/* Root auth provider: starts the silent session bootstrap once and gates the first paint on it. */
import { useEffect } from "react";
import type { ReactNode } from "react";
import { useAuthStore } from "@/lib/auth/store";
import styles from "./AuthProvider.module.css";

export interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const bootstrap = useAuthStore((state) => state.bootstrap);
  const status = useAuthStore((state) => state.status);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  if (status === "loading") {
    return (
      <div className={styles.splash}>
        <div className={styles.badge} aria-hidden="true">
          Rx
        </div>
        <p className={styles.label} role="status">
          Preparando tu farmacia…
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
