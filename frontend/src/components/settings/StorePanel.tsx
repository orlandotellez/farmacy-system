/* Store section: read-only branch details and the signed-in account, both drawn
   from the session because the backend exposes no store update endpoint. */

import { Badge, Card, CardBody } from "@/components/ui";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { useAuthStore } from "@/lib/auth/store";
import styles from "./StorePanel.module.css";

const MISSING_VALUE = "—";

export function StorePanel() {
  const user = useAuthStore((state) => state.user);
  const store = useAuthStore((state) => state.store);

  return (
    <section className={styles.section} aria-labelledby="settings-store-title">
      <div className={styles.heading}>
        <h2 className={styles.title} id="settings-store-title">
          Sucursal
        </h2>
        <p className={styles.hint}>Datos de la farmacia y de la cuenta con la que iniciaste sesión.</p>
      </div>

      <Card>
        <CardBody>
          <dl className={styles.grid}>
            <div className={styles.field}>
              <dt className={styles.term}>Sucursal</dt>
              <dd className={styles.value}>{store?.name ?? MISSING_VALUE}</dd>
            </div>
            <div className={styles.field}>
              <dt className={styles.term}>Dirección</dt>
              <dd className={styles.value}>{store?.address ?? MISSING_VALUE}</dd>
            </div>
            <div className={styles.field}>
              <dt className={styles.term}>Teléfono</dt>
              <dd className={styles.value}>{store?.phone ?? MISSING_VALUE}</dd>
            </div>
            <div className={styles.field}>
              <dt className={styles.term}>Usuario</dt>
              <dd className={styles.value}>{user?.name ?? MISSING_VALUE}</dd>
            </div>
            <div className={styles.field}>
              <dt className={styles.term}>Rol</dt>
              <dd className={styles.value}>
                {user ? <Badge tone="primary">{ROLE_LABELS[user.role]}</Badge> : MISSING_VALUE}
              </dd>
            </div>
            <div className={styles.field}>
              <dt className={styles.term}>Correo</dt>
              <dd className={styles.value}>{user?.email ?? MISSING_VALUE}</dd>
            </div>
          </dl>

          <p className={styles.note}>
            Estos valores provienen de la sesión activa: el backend todavía no expone una actualización de la
            sucursal, así que se muestran en modo lectura.
          </p>
        </CardBody>
      </Card>
    </section>
  );
}
