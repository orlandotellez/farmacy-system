/* Sidebar user block: avatar, name, role and the sign-out popover. */

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronUp, LogOut } from "lucide-react";

import { ROLE_LABELS } from "@/lib/auth/roles";
import { useAuthStore } from "@/lib/auth/store";

import styles from "./UserMenu.module.css";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  if (parts.length === 0) return "?";
  return parts.map((part) => part.charAt(0).toUpperCase()).join("");
}

export function UserMenu() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!user) return null;

  const handleLogout = async () => {
    setLeaving(true);
    try {
      await logout();
      navigate("/auth", { replace: true });
    } finally {
      setLeaving(false);
      setOpen(false);
    }
  };

  return (
    <div className={styles.container} ref={containerRef}>
      {open && (
        <div className={styles.panel} role="menu">
          <div className={styles.panelHeader}>
            <span className={styles.panelName}>{user.name}</span>
            <span className={styles.panelEmail}>{user.email}</span>
          </div>
          <button
            type="button"
            role="menuitem"
            className={styles.panelItem}
            onClick={handleLogout}
            disabled={leaving}
          >
            <LogOut size={16} />
            {leaving ? "Cerrando sesión…" : "Cerrar sesión"}
          </button>
        </div>
      )}

      <button
        type="button"
        className={styles.trigger}
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className={styles.avatar} aria-hidden="true">
          {initials(user.name)}
        </span>
        <span className={styles.identity}>
          <span className={styles.name}>{user.name}</span>
          <span className={styles.role}>{ROLE_LABELS[user.role]}</span>
        </span>
        <ChevronUp size={14} className={open ? styles.chevronOpen : styles.chevron} />
      </button>
    </div>
  );
}
