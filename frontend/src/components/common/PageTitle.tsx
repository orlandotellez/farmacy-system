/* Page header pattern: eyebrow, title, subtitle and a right-aligned actions slot. */

import type { ReactNode } from "react";
import styles from "./PageTitle.module.css";

export interface PageTitleProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function PageTitle({ eyebrow, title, subtitle, actions }: PageTitleProps) {
  return (
    <div className={styles.pageTitle}>
      <div className={styles.text}>
        {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
        <h1 className={styles.title}>{title}</h1>
        {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
      </div>
      {actions ? <div className={styles.actions}>{actions}</div> : null}
    </div>
  );
}
