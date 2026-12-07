/* Label and value layout for record detail panels, grouped in optional sections. */

import type { ReactNode } from "react";

import styles from "./DetailList.module.css";

export interface DetailItem {
  label: string;
  value: ReactNode;
}

export interface DetailSection {
  title?: string;
  items: DetailItem[];
}

export interface DetailListProps {
  sections: DetailSection[];
}

export function DetailList({ sections }: DetailListProps) {
  return (
    <div className={styles.wrapper}>
      {sections.map((section, sectionIndex) => (
        <section key={section.title ?? sectionIndex} className={styles.section}>
          {section.title ? <h3 className={styles.sectionTitle}>{section.title}</h3> : null}
          <dl className={styles.list}>
            {section.items.map((item) => (
              <div key={item.label} className={styles.row}>
                <dt className={styles.label}>{item.label}</dt>
                <dd className={styles.value}>{item.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
