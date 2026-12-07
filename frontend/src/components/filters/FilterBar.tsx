/* Borderless filter bar row: search slot, compact controls and right-aligned actions. */

import type { JSX, ReactNode } from "react";
import styles from "./FilterBar.module.css";

export interface FilterBarProps {
  search?: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
}

export function FilterBar({ search, children, actions }: FilterBarProps): JSX.Element {
  return (
    <div className={styles.bar}>
      {search ? <div className={styles.search}>{search}</div> : null}
      {children}
      {actions ? <div className={styles.actions}>{actions}</div> : null}
    </div>
  );
}
