/* Settings screen: read-only branch summary, printer management and the signed-in
   user's active sessions, stacked as admin sections. */

import { PageTitle } from "@/components/ui";
import { PrintersPanel } from "@/components/settings/PrintersPanel";
import { SessionsPanel } from "@/components/settings/SessionsPanel";
import { StorePanel } from "@/components/settings/StorePanel";
import styles from "./Settings.module.css";

export function Settings() {
  return (
    <>
      <PageTitle
        eyebrow="Administración"
        title="Ajustes"
        subtitle="Sucursal, impresoras y sesiones activas de tu equipo."
      />

      <div className={styles.sections}>
        <StorePanel />
        <PrintersPanel />
        <SessionsPanel />
      </div>
    </>
  );
}
