/* Sidebar navigation model: grouped entries with the roles allowed to see each screen. */

import {
  BarChart3,
  Boxes,
  Building2,
  ClipboardList,
  FileSpreadsheet,
  PackagePlus,
  Pill,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Tags,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react";

import type { Role } from "@/lib/api/types";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  roles: readonly Role[] | "all";
  end?: boolean;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

const ALL: readonly Role[] = ["admin", "farmaceutico", "cajero", "bodeguero"];

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "operacion",
    label: "Operación",
    items: [{ to: "/pos", label: "Punto de venta", icon: ShoppingCart, roles: ALL, end: true }],
  },
  {
    id: "catalogo",
    label: "Catálogo",
    items: [
      { to: "/medicines", label: "Medicamentos", icon: Pill, roles: ALL },
      { to: "/categories", label: "Categorías", icon: Tags, roles: ["admin", "farmaceutico", "bodeguero"] },
      { to: "/suppliers", label: "Proveedores", icon: Truck, roles: ["admin", "farmaceutico", "bodeguero"] },
    ],
  },
  {
    id: "clientes",
    label: "Clientes",
    items: [
      { to: "/clients", label: "Clientes", icon: Users, roles: ALL },
      { to: "/prescriptions", label: "Recetas", icon: ClipboardList, roles: ALL },
    ],
  },
  {
    id: "inventario",
    label: "Inventario",
    items: [
      { to: "/inventory", label: "Lotes y stock", icon: Boxes, roles: ["admin", "farmaceutico", "bodeguero"] },
      { to: "/purchases", label: "Compras", icon: PackagePlus, roles: ["admin", "farmaceutico", "bodeguero"] },
    ],
  },
  {
    id: "ventas",
    label: "Ventas",
    items: [
      { to: "/sales", label: "Ventas", icon: Receipt, roles: ALL },
      { to: "/invoices", label: "Facturas", icon: FileSpreadsheet, roles: ALL },
    ],
  },
  {
    id: "analisis",
    label: "Análisis",
    items: [
      { to: "/reports", label: "Reportes", icon: BarChart3, roles: ["admin", "farmaceutico"] },
      { to: "/reports/consolidated", label: "Consolidado", icon: Building2, roles: ["admin"] },
    ],
  },
  {
    id: "administracion",
    label: "Administración",
    items: [
      { to: "/users", label: "Usuarios", icon: ShieldCheck, roles: ["admin"] },
      { to: "/settings", label: "Ajustes", icon: Settings, roles: ["admin"] },
    ],
  },
];
