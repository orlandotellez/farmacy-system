/* Route tree and provider composition for the pharmacy application. */

import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { AppShell } from "@/components/layout/AppShell";
import { ToastProvider } from "@/components/ui";
import { RequireAuth, RequireRole } from "@/lib/auth/guards";
import { Auth } from "@/pages/auth/Auth";
import { ComingSoon } from "@/pages/ComingSoon";
import { Medicines } from "@/pages/medicines/Medicines";
import { NotFound } from "@/pages/NotFound";
import { Pos } from "@/pages/pos/Pos";
import { AuthProvider } from "@/providers/AuthProvider";
import { ThemeProvider } from "@/providers/ThemeProvider";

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
                    <ComingSoon
                      eyebrow="Catálogo"
                      title="Categorías"
                      subtitle="Agrupá medicamentos por familia terapéutica."
                    />
                  }
                />
                <Route
                  path="/suppliers"
                  element={
                    <ComingSoon
                      eyebrow="Catálogo"
                      title="Proveedores"
                      subtitle="Gestioná tus laboratorios y distribuidores."
                    />
                  }
                />
                <Route
                  path="/clients"
                  element={<ComingSoon eyebrow="Clientes" title="Clientes" subtitle="Historial y datos de contacto." />}
                />
                <Route
                  path="/prescriptions"
                  element={
                    <ComingSoon
                      eyebrow="Clientes"
                      title="Recetas"
                      subtitle="Validación y dispensación con trazabilidad."
                    />
                  }
                />
                <Route
                  path="/inventory"
                  element={
                    <ComingSoon eyebrow="Inventario" title="Lotes y stock" subtitle="Vencimientos y movimientos." />
                  }
                />
                <Route
                  path="/purchases"
                  element={
                    <ComingSoon eyebrow="Inventario" title="Compras" subtitle="Órdenes y recepción de mercadería." />
                  }
                />
                <Route
                  path="/sales"
                  element={<ComingSoon eyebrow="Ventas" title="Ventas" subtitle="Historial y anulaciones." />}
                />
                <Route
                  path="/invoices"
                  element={<ComingSoon eyebrow="Ventas" title="Facturas" subtitle="Comprobantes emitidos y anulados." />}
                />
                <Route
                  path="/reports"
                  element={
                    <ComingSoon eyebrow="Análisis" title="Reportes" subtitle="Ingresos, flujo de caja y productos top." />
                  }
                />
                <Route
                  path="/users"
                  element={
                    <RequireRole allowed={["admin"]}>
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
                    <RequireRole allowed={["admin"]}>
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
                    <RequireRole allowed={["admin"]}>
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
