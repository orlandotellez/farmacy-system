/* Route tree and provider composition for the pharmacy application. */

import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { AppShell } from "@/components/layout/AppShell";
import { ToastProvider } from "@/components/ui";
import { RequireAuth, RequireRole } from "@/lib/auth/guards";
import { Auth } from "@/pages/auth/Auth";
import { Categories } from "@/pages/categories/Categories";
import { Clients } from "@/pages/clients/Clients";
import { Inventory } from "@/pages/inventory/Inventory";
import { Invoices } from "@/pages/invoices/Invoices";
import { Medicines } from "@/pages/medicines/Medicines";
import { NotFound } from "@/pages/NotFound";
import { Pos } from "@/pages/pos/Pos";
import { RouteFallback } from "@/pages/RouteFallback";
import { Prescriptions } from "@/pages/prescriptions/Prescriptions";
import { Purchases } from "@/pages/purchases/Purchases";
import { Sales } from "@/pages/sales/Sales";
import { Settings } from "@/pages/settings/Settings";
import { Suppliers } from "@/pages/suppliers/Suppliers";
import { Users } from "@/pages/users/Users";
import { AuthProvider } from "@/providers/AuthProvider";
import { ThemeProvider } from "@/providers/ThemeProvider";

const Reports = lazy(() =>
  import("@/pages/reports/Reports").then((module) => ({ default: module.Reports })),
);

const Consolidated = lazy(() =>
  import("@/pages/reports/Consolidated").then((module) => ({ default: module.Consolidated })),
);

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
                      <Suspense fallback={<RouteFallback />}>
                        <Reports />
                      </Suspense>
                    </RequireRole>
                  }
                />
                <Route
                  path="/reports/consolidated"
                  element={
                    <RequireRole allowed={ADMIN_ROLES}>
                      <Suspense fallback={<RouteFallback />}>
                        <Consolidated />
                      </Suspense>
                    </RequireRole>
                  }
                />
                <Route
                  path="/users"
                  element={
                    <RequireRole allowed={ADMIN_ROLES}>
                      <Users />
                    </RequireRole>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <RequireRole allowed={ADMIN_ROLES}>
                      <Settings />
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
