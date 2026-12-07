/* Theme switch button used in the shell footer and on the auth screen edge. */

import { Moon, Sun } from "lucide-react";

import { useTheme } from "@/providers/ThemeProvider";

import styles from "./ThemeToggle.module.css";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const label = isDark ? "Cambiar a tema claro" : "Cambiar a tema oscuro";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={[styles.toggle, className].filter(Boolean).join(" ")}
      aria-label={label}
      title={label}
    >
      {isDark ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}
