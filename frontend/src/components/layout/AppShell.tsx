/* Application shell: fixed 224px sidebar plus a rounded content frame, with a mobile drawer. */

import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { Menu } from "lucide-react";

import type { BusinessStore } from "@/lib/api";
import { canAccess } from "@/lib/auth/roles";
import { useAuthStore } from "@/lib/auth/store";

import { ArchivedStoreHistory } from "@/components/reports/ArchivedStoreHistory";

import { Logo } from "./Logo";
import { MobileTabBar } from "./MobileTabBar";
import { StoreSelector } from "./StoreSelector";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "./UserMenu";
import { NAV_GROUPS } from "./navigation";

import styles from "./AppShell.module.css";

export function AppShell() {
  const user = useAuthStore((state) => state.user);
  const store = useAuthStore((state) => state.store);
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [archivedStore, setArchivedStore] = useState<BusinessStore | null>(null);
  const isPos = location.pathname.startsWith("/pos");
  const outletKey = store?.id ?? "sin-sucursal";
  const storeInitials = (store?.name ?? "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => canAccess(user?.role, item.roles)),
  })).filter((group) => group.items.length > 0);

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar} data-open={drawerOpen || undefined}>
        <div className={styles.brand}>
          <span className={styles.brandMark}>
            <Logo size={30} />
          </span>
          <span className={styles.brandName}>Farmacia</span>
        </div>

        <nav className={styles.nav} aria-label="Navegación principal">
          {groups.map((group) => (
            <div key={group.id} className={styles.group}>
              <p className={styles.groupLabel}>{group.label}</p>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    isActive ? `${styles.navItem} ${styles.navItemActive}` : styles.navItem
                  }
                >
                  <item.icon size={16} className={styles.navIcon} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className={styles.footer}>
          <StoreSelector onSelectArchived={setArchivedStore} />
          <div className={styles.footerRow}>
            <UserMenu />
            <div className={styles.footerAside}>
              <ThemeToggle />
            </div>
          </div>
        </div>
      </aside>

      {drawerOpen && (
        <button
          type="button"
          className={styles.scrim}
          aria-label="Cerrar menú"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <div className={styles.main}>
        <header className={styles.topbar}>
          <button
            type="button"
            className={styles.topbarButton}
            onClick={() => setDrawerOpen(true)}
            aria-label="Abrir menú"
            aria-expanded={drawerOpen}
          >
            <Menu size={18} />
          </button>
          <span className={styles.topbarBrand} />
          <button
            type="button"
            className={styles.storeChip}
            onClick={() => setDrawerOpen(true)}
            aria-label={`Sucursal: ${store?.name ?? "sin sucursal"}. Abrir menú`}
          >
            {storeInitials}
          </button>
        </header>

        <main className={`${styles.content} ${isPos ? styles.contentPos : ""}`}>
          {isPos ? (
            <Outlet key={outletKey} />
          ) : (
            <div className={styles.page}>
              <Outlet key={outletKey} />
            </div>
          )}
        </main>
      </div>

      <MobileTabBar />

      {archivedStore !== null && (
        <ArchivedStoreHistory
          storeId={archivedStore.id}
          storeName={archivedStore.name}
          isArchived
          isPrimary={archivedStore.is_primary}
          onClose={() => setArchivedStore(null)}
        />
      )}
    </div>
  );
}
