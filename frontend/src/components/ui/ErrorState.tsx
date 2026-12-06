/* Error state with a destructive icon, message and an optional retry action. */

import { CircleAlert, RefreshCw } from "lucide-react";
import { Button } from "./Button";
import styles from "./ErrorState.module.css";

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?(): void;
}

export function ErrorState({ title = "No se pudo cargar la información", message, onRetry }: ErrorStateProps) {
  return (
    <div className={styles.errorState} role="alert">
      <span className={styles.icon} aria-hidden="true">
        <CircleAlert size={22} />
      </span>
      <p className={styles.title}>{title}</p>
      <p className={styles.message}>{message}</p>
      {onRetry ? (
        <Button type="button" variant="secondary" size="md" icon={RefreshCw} onClick={onRetry} className={styles.action}>
          Reintentar
        </Button>
      ) : null}
    </div>
  );
}
