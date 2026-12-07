/* Label and compact control pair: the only place a filter shows a visible label. */

import type { CSSProperties, JSX, ReactNode } from "react";
import styles from "./FilterField.module.css";

export interface FilterFieldProps {
  label: string;
  htmlFor?: string;
  children: ReactNode;
  minWidth?: string;
}

export function FilterField({ label, htmlFor, children, minWidth }: FilterFieldProps): JSX.Element {
  const style: CSSProperties | undefined = minWidth ? { minWidth } : undefined;

  return (
    <div className={styles.field} style={style}>
      <label className={styles.label} htmlFor={htmlFor}>
        {label}
      </label>
      {children}
    </div>
  );
}
