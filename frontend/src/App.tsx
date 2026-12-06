/* Route tree and provider composition for the pharmacy application. */

import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { AppShell } from "@/components/layout/AppShell";
import { ToastProvider } from "@/components/ui";
import { RequireAuth, RequireRole } from "@/lib/auth/guards";
import { Auth } from "@/pages/auth/Auth";
import { Categories } from "@/pages/categories/Categories";
import { Clients } from "@/pages/clients/Clients";
import { ComingSoon } from "@/pages/ComingSoon";
import { Inventory } from "@/pages/inventory/Inventory";
import { Invoices } from "@/pages/invoices/Invoices";
import { Medicines } from "@/pages/medicines/Medicines";
import { NotFound } from "@/pages/NotFound";
import { Pos } from "@/pages/pos/Pos";
import { Prescriptions } from "@/pages/prescriptions/Prescriptions";
import { Purchases } from "@/pages/purchases/Purchases";
import { Sales } from "@/pages/sales/Sales";
import { Suppliers } from "@/pages/suppliers/Suppliers";
import { AuthProvider } from "@/providers/AuthProvider";
import { ThemeProvider } from "@/providers/ThemeProvider";

const CATALOG_ROLES = ["admin", "farmaceutico", "bodeguero"] as const;
const REPORT_ROLES = ["admin", "farmaceutico"] as const;
const ADMIN_ROLES = ["admin"] as const;

export function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <Routes>
              <Route path="/auth" element={<Auth />} />

              <Route
                element={
                  <RequireAuth>
                    <AppShell />
                  </RequireAuth>
                }
              >
                <Route index element={<Navigate to="/pos" replace />} />
                <Route path="/pos" element={<Pos />} />
                <Route path="/medicines" element={<Medicines />} />
                <Route
                  path="/categories"
                  element={
                    <RequireRole allowed={CATALOG_ROLES}>
                      <Categories />
                    </RequireRole>
                  }
                />
                <Route
                  path="/suppliers"
                  element={
                    <RequireRole allowed={CATALOG_ROLES}>
                      <Suppliers />
                    </RequireRole>
                  }
                />
                <Route path="/clients" element={<Clients />} />
                <Route path="/prescriptions" element={<Prescriptions />} />
                <Route
                  path="/inventory"
                  element={
                    <RequireRole allowed={CATALOG_ROLES}>
                      <Inventory />
                    </RequireRole>
                  }
                />
                <Route
                  path="/purchases"
                  element={
                    <RequireRole allowed={CATALOG_ROLES}>
                      <Purchases />
                    </RequireRole>
                  }
                />
                <Route path="/sales" element={<Sales />} />
                <Route path="/invoices" element={<Invoices />} />
                <Route
                  path="/reports"
                  element={
                    <RequireRole allowed={REPORT_ROLES}>
                      <ComingSoon
                        eyebrow="Análisis"
                        title="Reportes"
                        subtitle="Ingresos, flujo de caja y productos top."
                      />
                    </RequireRole>
                  }
                />
                <Route
                  path="/users"
                  element={
                    <RequireRole allowed={ADMIN_ROLES}>
                      <ComingSoon
                        eyebrow="Administración"
                        title="Usuarios"
                        subtitle="Equipo, roles y sesiones activas."
                      />
                    </RequireRole>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <RequireRole allowed={ADMIN_ROLES}>
                      <ComingSoon
                        eyebrow="Administración"
                        title="Ajustes"
                        subtitle="Datos de la sucursal, impresoras y tickets."
                      />
                    </RequireRole>
                  }
                />
                <Route
                  path="/audit"
                  element={
                    <RequireRole allowed={ADMIN_ROLES}>
                      <ComingSoon
                        eyebrow="Administración"
                        title="Auditoría"
                        subtitle="Registro de acciones sensibles."
                      />
                    </RequireRole>
                  }
                />
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
