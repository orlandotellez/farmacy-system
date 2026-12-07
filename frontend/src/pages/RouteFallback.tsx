/* Loading placeholder for lazily loaded routes inside the application shell. */

import { Skeleton } from "@/components/ui";

import styles from "./RouteFallback.module.css";

export function RouteFallback() {
  return (
    <div className={styles.stack} aria-busy="true" aria-live="polite">
      <Skeleton height="2rem" width="12rem" />
      <Skeleton height="5rem" />
      <Skeleton height="17.5rem" />
    </div>
  );
}
