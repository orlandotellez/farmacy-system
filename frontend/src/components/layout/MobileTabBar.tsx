/* Bottom navigation for narrow viewports, mirroring Cajora's mobile tab bar. */

import { Link, useLocation } from "react-router-dom";
import { Boxes, Pill, Receipt, ShoppingCart, Users } from "lucide-react";

import { canAccess } from "@/lib/auth/roles";
import { useAuthStore } from "@/lib/auth/store";

import styles from "./MobileTabBar.module.css";

const TABS = [
  { to: "/pos", label: "Vender", icon: ShoppingCart, roles: "all" },
  { to: "/medicines", label: "Catálogo", icon: Pill, roles: ["admin", "farmaceutico", "bodeguero"] },
  { to: "/sales", label: "Ventas", icon: Receipt, roles: "all" },
  { to: "/inventory", label: "Inventario", icon: Boxes, roles: ["admin", "farmaceutico", "bodeguero"] },
  { to: "/clients", label: "Clientes", icon: Users, roles: "all" },
] as const;

export function MobileTabBar() {
  const user = useAuthStore((state) => state.user);
  const { pathname } = useLocation();

  const tabs = TABS.filter((tab) => canAccess(user?.role, tab.roles));

  if (tabs.length === 0) return null;

  return (
    <nav className={styles.bar} aria-label="Navegación inferior">
      {tabs.map((tab) => {
        const active = pathname === tab.to || pathname.startsWith(`${tab.to}/`);
        return (
          <Link
            key={tab.to}
            to={tab.to}
            className={active ? `${styles.tab} ${styles.tabActive}` : styles.tab}
            aria-current={active ? "page" : undefined}
          >
            <span className={styles.iconWrap}>
              <tab.icon size={22} />
            </span>
            <span className={styles.label}>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
