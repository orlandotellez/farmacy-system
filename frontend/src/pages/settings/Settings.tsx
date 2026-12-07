/* Settings screen: branch switcher in the page header and the tabbed admin sections for the active
   branch data, printers and sessions, with the active tab kept in the URL. */

import { useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { useSearchParams } from "react-router-dom";

import { PageTitle } from "@/components/ui";
import { BusinessDataPanel } from "@/components/settings/BusinessDataPanel";
import { BusinessStoreSwitcher } from "@/components/settings/BusinessStoreSwitcher";
import { PrintersPanel } from "@/components/settings/PrintersPanel";
import { SessionsPanel } from "@/components/settings/SessionsPanel";
import { StorePanel } from "@/components/settings/StorePanel";
import styles from "./Settings.module.css";

type SettingsTab = "general" | "printers" | "sessions";

const TAB_ORDER: readonly SettingsTab[] = ["general", "printers", "sessions"];
const TAB_LABELS: Record<SettingsTab, string> = {
  general: "General",
  printers: "Impresoras",
  sessions: "Sesiones",
};
const DEFAULT_TAB: SettingsTab = "general";

const TAB_ID = (tab: SettingsTab) => `settings-tab-${tab}`;
const PANEL_ID = (tab: SettingsTab) => `settings-panel-${tab}`;

function isSettingsTab(value: string | null): value is SettingsTab {
  return value !== null && TAB_ORDER.some((tab) => tab === value);
}

export function Settings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [editingStore, setEditingStore] = useState(false);

  const tabParam = searchParams.get("tab");
  const activeTab: SettingsTab = isSettingsTab(tabParam) ? tabParam : DEFAULT_TAB;

  function selectTab(tab: SettingsTab): void {
    const next = new URLSearchParams(searchParams);
    if (tab === DEFAULT_TAB) next.delete("tab");
    else next.set("tab", tab);
    setSearchParams(next, { replace: true });
  }

  function handleTabsKeyDown(event: ReactKeyboardEvent<HTMLDivElement>): void {
    const keys = ["ArrowRight", "ArrowLeft", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();

    const current = TAB_ORDER.indexOf(activeTab);
    let next = current;
    if (event.key === "ArrowRight") next = (current + 1) % TAB_ORDER.length;
    else if (event.key === "ArrowLeft") next = (current - 1 + TAB_ORDER.length) % TAB_ORDER.length;
    else if (event.key === "Home") next = 0;
    else next = TAB_ORDER.length - 1;

    const target = TAB_ORDER[next];
    selectTab(target);
    requestAnimationFrame(() => {
      document.getElementById(TAB_ID(target))?.focus();
    });
  }

  return (
    <>
      <PageTitle
        eyebrow="Administración"
        title="Ajustes"
        subtitle="Sucursales, impresoras y sesiones activas de tu equipo."
        actions={<BusinessStoreSwitcher />}
      />

      <div
        className={styles.tabs}
        role="tablist"
        aria-label="Secciones de ajustes"
        onKeyDown={handleTabsKeyDown}
      >
        {TAB_ORDER.map((tab) => {
          const active = tab === activeTab;
          return (
            <button
              key={tab}
              id={TAB_ID(tab)}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={PANEL_ID(tab)}
              tabIndex={active ? 0 : -1}
              className={active ? `${styles.tab} ${styles.tabActive}` : styles.tab}
              onClick={() => selectTab(tab)}
            >
              {TAB_LABELS[tab]}
            </button>
          );
        })}
      </div>

      <div
        id={PANEL_ID(activeTab)}
        role="tabpanel"
        aria-labelledby={TAB_ID(activeTab)}
        className={styles.panel}
      >
        {activeTab === "general" && (
          <StorePanel onEdit={() => setEditingStore(true)} />
        )}
        {activeTab === "printers" && <PrintersPanel />}
        {activeTab === "sessions" && <SessionsPanel />}
      </div>

      <BusinessDataPanel open={editingStore} onClose={() => setEditingStore(false)} />
    </>
  );
}
