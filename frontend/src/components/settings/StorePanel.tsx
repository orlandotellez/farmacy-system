/* Store section of the settings screen: the active branch data with the entry to its edit panel and
   the account of the signed-in person. */

import { Pencil } from "lucide-react";

import { Badge, Button, Card, CardBody } from "@/components/ui";
import { ROLE_LABELS } from "@/lib/auth/roles";
import { useAuthStore } from "@/lib/auth/store";
import { useCanManageStores } from "./useCanManageStores";
import styles from "./StorePanel.module.css";

const MISSING_VALUE = "—";
const READ_ONLY_NOTE =
  "Solo quien administra la sucursal principal puede cambiar estos datos.";

export interface StorePanelProps {
  onEdit?(): void;
}

export function StorePanel({ onEdit }: StorePanelProps) {
  const user = useAuthStore((state) => state.user);
  const store = useAuthStore((state) => state.store);
  const stores = useAuthStore((state) => state.stores);
  const canManage = useCanManageStores();

  const activeEntry = stores.find((entry) => entry.id === store?.id) ?? null;
  const branchName = activeEntry?.name ?? store?.name ?? MISSING_VALUE;
  const isPrimary = activeEntry?.is_primary ?? true;

  return (
    <>
      <section className={styles.section} aria-labelledby="settings-store-title">
        <div className={styles.headingRow}>
          <div className={styles.heading}>
            <h2 className={styles.title} id="settings-store-title">
              Sucursal
            </h2>
            <p className={styles.hint}>Datos de la sucursal activa: cambian solo esta sucursal.</p>
          </div>
          {canManage && onEdit ? (
            <Button type="button" variant="secondary" icon={Pencil} onClick={onEdit}>
              Editar datos
            </Button>
          ) : null}
        </div>

        <Card>
          <CardBody>
            <dl className={styles.grid}>
              <div className={styles.field}>
                <dt className={styles.term}>Sucursal</dt>
                <dd className={styles.valueRow}>
                  <span className={styles.value}>{branchName}</span>
                  <Badge tone={isPrimary ? "primary" : "neutral"}>
                    {isPrimary ? "Sucursal principal" : "Sucursal"}
                  </Badge>
                </dd>
              </div>
              <div className={styles.field}>
                <dt className={styles.term}>Dirección</dt>
                <dd className={styles.value}>{store?.address ?? MISSING_VALUE}</dd>
              </div>
              <div className={styles.field}>
                <dt className={styles.term}>Teléfono</dt>
                <dd className={styles.value}>{store?.phone ?? MISSING_VALUE}</dd>
              </div>
            </dl>

            {!canManage && <p className={styles.note}>{READ_ONLY_NOTE}</p>}
          </CardBody>
        </Card>
      </section>

      <section className={styles.section} aria-labelledby="settings-account-title">
        <div className={styles.heading}>
          <h2 className={styles.title} id="settings-account-title">
            Cuenta
          </h2>
          <p className={styles.hint}>Con qué usuario iniciaste sesión en este equipo.</p>
        </div>

        <Card>
          <CardBody>
            <dl className={styles.grid}>
              <div className={styles.field}>
                <dt className={styles.term}>Usuario</dt>
                <dd className={styles.value}>{user?.name ?? MISSING_VALUE}</dd>
              </div>
              <div className={styles.field}>
                <dt className={styles.term}>Rol</dt>
                <dd className={styles.valueRow}>
                  {user ? <Badge tone="primary">{ROLE_LABELS[user.role]}</Badge> : MISSING_VALUE}
                </dd>
              </div>
              <div className={styles.field}>
                <dt className={styles.term}>Correo</dt>
                <dd className={styles.value}>{user?.email ?? MISSING_VALUE}</dd>
              </div>
            </dl>
          </CardBody>
        </Card>
      </section>
    </>
  );
}
