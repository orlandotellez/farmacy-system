/* Domain types for the pharmacy API, mirrored from the Fastify DTOs and
   response contracts in backend-fastify/src/modules. */

import type { PaginationQuery } from "./client";

export type Role = "admin" | "farmaceutico" | "cajero" | "bodeguero";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  email_verified: boolean;
  role: Role;
  phone?: string;
  image?: string;
  store_id: string;
  created_at: string;
  updated_at: string;
}

export interface StoreInfo {
  id: string;
  name: string;
  address?: string;
  phone?: string;
}

export interface AuthResponse {
  message: string;
  user: AuthUser;
  store: StoreInfo;
  accessToken: string;
  refreshToken: string;
}

export type LoginResponse = AuthResponse;
export type RefreshResponse = AuthResponse;
export type RegisterStoreResponse = AuthResponse;

export interface AuthSession {
  id: string;
  expires_at: string;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
  updated_at: string;
}

export interface AuthSessionList {
  sessions: AuthSession[];
}

export interface MessageResponse {
  message: string;
}

export interface ForgotPasswordResponse extends MessageResponse {
  expires_at: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterStorePayload {
  storeName: string;
  storeAddress?: string;
  storePhone?: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
}

export interface VerifyEmailPayload {
  identifier: string;
  code: string;
}

export interface EmailPayload {
  email: string;
}

export interface ResetPasswordPayload {
  email: string;
  code: string;
  newPassword: string;
}

export type UnitType =
  | "unidad"
  | "paquete"
  | "caja"
  | "frasco"
  | "tubo"
  | "sobre"
  | "blister"
  | "ampolleta"
  | "gotero"
  | "aerosol"
  | "crema"
  | "jarabe"
  | "tableta"
  | "capsula"
  | "botella"
  | "bolsa";

export interface NamedRelation {
  id: string;
  name: string;
}

export interface Medicine {
  id: string;
  barcode?: string;
  internal_code?: string;
  commercial_name: string;
  generic_name?: string;
  active_ingredient?: string;
  concentration?: string;
  presentation?: string;
  pharmaceutical_form?: string;
  laboratory?: string;
  category_id?: string;
  supplier_id?: string;
  unit_type?: string;
  unit_quantity?: number;
  purchase_price: number;
  sale_price: number;
  stock: number;
  low_stock_threshold: number;
  requires_prescription: boolean;
  is_controlled: boolean;
  image?: string;
  active: boolean;
  category?: NamedRelation | null;
  supplier?: NamedRelation | null;
  created_at: string;
  updated_at: string;
}

export interface MedicinePayload {
  barcode?: string;
  internal_code?: string;
  commercial_name: string;
  generic_name?: string;
  active_ingredient?: string;
  concentration?: string;
  presentation?: string;
  pharmaceutical_form?: string;
  laboratory?: string;
  category_id?: string | null;
  supplier_id?: string | null;
  unit_type?: UnitType | null;
  unit_quantity?: number;
  purchase_price?: number;
  sale_price: number;
  stock?: number;
  low_stock_threshold?: number;
  requires_prescription?: boolean;
  is_controlled?: boolean;
  image?: string;
  active?: boolean;
}

export type MedicineUpdatePayload = Partial<MedicinePayload>;

export interface Category {
  id: string;
  name: string;
  description?: string;
  medicine_count?: number;
  created_at: string;
  updated_at: string;
}

export interface CategorySimple {
  id: string;
  name: string;
  description: string | null;
}

export interface CategoryPayload {
  name: string;
  description?: string | null;
}

export type CategoryUpdatePayload = Partial<CategoryPayload>;

export interface Client {
  id: string;
  full_name: string;
  document_type: string;
  document_number?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  birth_date?: string | null;
  sex?: string | null;
  allergies?: string | null;
  chronic_diseases?: string | null;
  observations?: string | null;
  is_frequent: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClientPayload {
  full_name: string;
  document_type?: "cedula" | "ruc" | "pasaporte" | "otro";
  document_number?: string;
  phone?: string;
  email?: string;
  address?: string;
  birth_date?: string;
  sex?: string;
  allergies?: string;
  chronic_diseases?: string;
  observations?: string;
  is_frequent?: boolean;
}

export type ClientUpdatePayload = Partial<ClientPayload>;

export interface ClientSaleSummary {
  id: string;
  total: number;
  created_at: string;
}

export interface ClientPrescriptionSummary {
  id: string;
  number: string;
  status: string;
}

export interface FrequentProduct {
  medicine_id: string;
  medicine_name: string;
  quantity: number;
}

export interface ClientHistoryEntry {
  client: Client;
  sales: ClientSaleSummary[];
  prescriptions: ClientPrescriptionSummary[];
  total_spent: number;
  visit_count: number;
  frequent_products: FrequentProduct[];
}

export type PaymentMethod =
  | "efectivo"
  | "tarjeta_debito"
  | "tarjeta_credito"
  | "transferencia"
  | "pago_movil"
  | "mixto";

export type SaleStatus = "completada" | "anulada";

export type GroupBy = "day" | "week" | "month";

export interface SaleItem {
  id: string;
  medicine_id: string;
  medicine_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  batch_id?: string | null;
}

export interface Sale {
  id: string;
  subtotal: number;
  total: number;
  payment_method: PaymentMethod;
  amount_received?: number | null;
  change_given?: number | null;
  status: SaleStatus;
  cancellation_reason?: string | null;
  cancelled_at?: string | null;
  cancelled_by?: string | null;
  user_id: string;
  user_name?: string | null;
  client_id?: string | null;
  client_name?: string | null;
  prescription_id?: string | null;
  created_at: string;
  updated_at: string;
  items: SaleItem[];
}

export interface SaleItemPayload {
  medicine_id: string;
  quantity: number;
  unit_price?: number;
  batch_id?: string;
}

export interface SalePayload {
  items: SaleItemPayload[];
  payment_method: PaymentMethod;
  amount_received?: number;
  client_id?: string;
  prescription_id?: string;
}

export interface TopProduct {
  medicine_id: string;
  medicine_name: string;
  quantity: number;
  revenue: number;
}

export interface SaleReport {
  total_sales: number;
  total_revenue: number;
  total_profit: number;
  average_ticket: number;
  by_payment_method: Record<string, number>;
  top_products: TopProduct[];
}

export interface RevenueTrendItem {
  period: string;
  revenue: number;
  count: number;
}

export type PrescriptionStatus = "pendiente" | "validada" | "expirada" | "anulada";

export interface PrescriptionItem {
  id: string;
  medicine_id: string;
  medicine_name: string;
  quantity: number;
  authorized_quantity: number;
  authorized_by?: string | null;
}

export interface Prescription {
  id: string;
  number: string;
  doctor_name?: string | null;
  medical_center?: string | null;
  issue_date?: string | null;
  expiry_date?: string | null;
  image?: string | null;
  notes?: string | null;
  status: PrescriptionStatus;
  validated_by?: string | null;
  validated_at?: string | null;
  client_id?: string | null;
  client_name?: string | null;
  items: PrescriptionItem[];
  created_at: string;
  updated_at: string;
}

export interface PrescriptionItemPayload {
  medicine_id: string;
  quantity: number;
}

export interface PrescriptionPayload {
  number: string;
  doctor_name?: string;
  medical_center?: string;
  issue_date?: string;
  expiry_date?: string;
  image?: string;
  notes?: string;
  client_id?: string | null;
  items: PrescriptionItemPayload[];
}

export type PrescriptionUpdatePayload = Partial<PrescriptionPayload>;

export interface PrescriptionValidatePayload {
  authorized_items?: PrescriptionItemPayload[];
}

export interface Supplier {
  id: string;
  name: string;
  company?: string | null;
  ruc?: string | null;
  contact_name?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  notes?: string | null;
  is_active: boolean;
  medicine_count?: number;
  created_at: string;
  updated_at: string;
}

export interface SupplierPayload {
  name: string;
  company?: string | null;
  ruc?: string | null;
  contact_name?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  notes?: string | null;
  is_active?: boolean;
}

export type SupplierUpdatePayload = Partial<SupplierPayload>;

export interface Batch {
  id: string;
  batch_number: string;
  medicine_id: string;
  medicine_name?: string | null;
  purchase_id?: string | null;
  supplier_id?: string | null;
  supplier_name?: string | null;
  manufacture_date?: string | null;
  expiry_date: string;
  quantity: number;
  unit_cost?: number | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface TodayKpi {
  revenue: number;
  sales_count: number;
  average_ticket: number;
  items_sold: number;
}

export interface PaymentBreakdown {
  method: string;
  count: number;
  total: number;
}

export interface RecentSale {
  id: string;
  subtotal: number;
  total: number;
  payment_method: string;
  status: string;
  user_id: string;
  user_name?: string | null;
  client_id?: string | null;
  client_name?: string | null;
  prescription_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface RevenuePoint {
  period: string;
  revenue: number;
}

export interface DashboardReports {
  today: TodayKpi;
  low_stock_count: number;
  out_of_stock_count: number;
  expiring_soon_count: number;
  expired_count: number;
  revenue_30d: RevenuePoint[];
  sales_by_payment: PaymentBreakdown[];
  top_products_week: TopProduct[];
  recent_sales: RecentSale[];
}

export type MedicineQuery = PaginationQuery & {
  category_id?: string;
  supplier_id?: string;
  active?: boolean;
  requires_prescription?: boolean;
  is_controlled?: boolean;
  low_stock?: boolean;
  out_of_stock?: boolean;
};

export type CategoryQuery = PaginationQuery;

export type ClientQuery = PaginationQuery & {
  is_frequent?: boolean;
};

export type SupplierQuery = PaginationQuery & {
  is_active?: boolean;
};

export type SaleQuery = PaginationQuery & {
  from?: string;
  to?: string;
  payment_method?: PaymentMethod;
  user_id?: string;
  status?: SaleStatus;
  min_amount?: number;
  min_items?: number;
};

export type SaleReportQuery = {
  from?: string;
  to?: string;
};

export type RevenueTrendQuery = {
  start_date: string;
  end_date: string;
  group_by: GroupBy;
};

export type PrescriptionQuery = PaginationQuery & {
  status?: PrescriptionStatus;
  client_id?: string;
};

export type PurchaseStatus = "borrador" | "pendiente" | "aprobada" | "recibida" | "anulada";

export interface PurchaseItem {
  id: string;
  medicine_id: string;
  medicine_name: string;
  quantity: number;
  unit_cost: number;
  line_total: number;
  received: number;
}

export interface Purchase {
  id: string;
  number: string;
  status: PurchaseStatus;
  supplier_id?: string | null;
  supplier_name?: string | null;
  expected_date?: string | null;
  notes?: string | null;
  total: number;
  approved_by?: string | null;
  approved_at?: string | null;
  received_by?: string | null;
  received_at?: string | null;
  user_id: string;
  user_name?: string | null;
  created_at: string;
  updated_at: string;
  items: PurchaseItem[];
}

export interface PurchaseItemPayload {
  medicine_id: string;
  quantity: number;
  unit_cost: number;
}

export interface PurchasePayload {
  supplier_id?: string;
  expected_date?: string;
  notes?: string;
  items: PurchaseItemPayload[];
}

export type PurchaseUpdatePayload = Partial<PurchasePayload>;

export interface ReceiveBatchPayload {
  batch_number: string;
  medicine_id: string;
  manufacture_date?: string;
  expiry_date: string;
  quantity: number;
  unit_cost?: number;
}

export interface ReceivePurchasePayload {
  batches: ReceiveBatchPayload[];
}

export type PurchaseQuery = PaginationQuery & {
  status?: PurchaseStatus | "";
  supplier_id?: string;
};

export interface BatchPayload {
  batch_number: string;
  medicine_id: string;
  purchase_id?: string;
  supplier_id?: string;
  manufacture_date?: string;
  expiry_date: string;
  quantity: number;
  unit_cost?: number;
  notes?: string;
}

export interface BatchUpdatePayload {
  batch_number?: string;
  expiry_date?: string;
  quantity?: number;
  notes?: string;
}

export type BatchQuery = PaginationQuery & {
  medicine_id?: string;
  supplier_id?: string;
  expiring_soon?: boolean;
  expired?: boolean;
  expiration_alert_days?: number;
};

export type InventoryMovementType =
  | "entrada"
  | "salida"
  | "ajuste"
  | "venta"
  | "merma"
  | "devolucion";

export interface InventoryMovement {
  id: string;
  medicine_id: string;
  medicine_name?: string | null;
  movement_type: InventoryMovementType;
  quantity: number;
  note?: string | null;
  user_id: string;
  user_name?: string | null;
  batch_id?: string | null;
  created_at: string;
}

export interface InventoryMovementPayload {
  medicine_id: string;
  movement_type: InventoryMovementType;
  quantity: number;
  note?: string;
  batch_id?: string;
}

export type InventoryQuery = PaginationQuery & {
  medicine_id?: string;
  movement_type?: InventoryMovementType;
  from?: string;
  to?: string;
};

export interface ProductStock {
  medicine_id: string;
  medicine_name: string;
  stock: number;
  low_stock_threshold: number;
  is_low_stock: boolean;
}

export interface LowStockResponse {
  data: ProductStock[];
  count: number;
}

export type InvoiceType = "ticket" | "simplificada" | "fiscal";

export type InvoiceStatus = "emitida" | "anulada";

export interface Invoice {
  id: string;
  number: string;
  invoice_type: InvoiceType;
  sale_id: string;
  client_id?: string | null;
  client_name?: string | null;
  client_document?: string | null;
  client_address?: string | null;
  client_phone?: string | null;
  client_email?: string | null;
  subtotal: number;
  total: number;
  status: InvoiceStatus;
  cancelled_at?: string | null;
  cancelled_by?: string | null;
  issued_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface InvoicePayload {
  sale_id: string;
  invoice_type: "simplificada" | "fiscal";
  client_name?: string;
  client_document?: string;
  client_address?: string;
  client_phone?: string;
  client_email?: string;
}

export interface InvoiceCancelPayload {
  reason: string;
}

export type InvoiceQuery = PaginationQuery & {
  invoice_type?: InvoiceType;
  from?: string;
  to?: string;
};

export type FinancialReportQuery = {
  from?: string;
  to?: string;
};

export interface ProductFinancial {
  medicine_id: string;
  medicine_name: string;
  quantity: number;
  revenue: number;
  profit: number;
}

export interface LaboratoryFinancial {
  laboratory: string;
  revenue: number;
  profit: number;
}

export interface CashFlowItem {
  period: string;
  revenue: number;
  purchases: number;
}

export interface FinancialReport {
  total_revenue: number;
  total_cost: number;
  total_profit: number;
  profit_margin: number;
  by_product: ProductFinancial[];
  by_laboratory: LaboratoryFinancial[];
  cash_flow: CashFlowItem[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  email_verified: boolean;
  role: Role;
  phone?: string | null;
  image?: string | null;
  store_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserPayload {
  name: string;
  email: string;
  password: string;
  role?: Role;
  phone?: string;
}

export interface UserUpdatePayload {
  name?: string;
  email?: string;
  role?: Role;
  phone?: string | null;
}

export type UserQuery = PaginationQuery & {
  role?: Role;
};

export type PrinterConnection = "net" | "usb" | "bluetooth";

export type PrinterProfile = "escpos" | "star_line";

export type PrinterStatus = "unknown" | "online" | "offline" | "error" | "out_of_paper";

export type PrinterRole = "receipt" | "kitchen" | "both";

export type PrinterCutType = "full" | "partial";

export type PaperWidth = 58 | 80;

export type PrinterCodepage = "CP850" | "CP858" | "CP1252" | "ISO-8859-1";

export interface Printer {
  id: string;
  store_id: string;
  name: string;
  connection_type: PrinterConnection;
  address: string;
  port: number | null;
  paper_width: number;
  profile: PrinterProfile;
  codepage: string;
  auto_cut: boolean;
  cut_type: PrinterCutType | null;
  open_cash_drawer: boolean;
  default_copies: number;
  role: PrinterRole;
  is_default: boolean;
  is_active: boolean;
  last_status: PrinterStatus;
  last_seen_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PrinterList {
  printers: Printer[];
}

export type PrinterPayload = {
  name: string;
  role: PrinterRole;
  paper_width: PaperWidth;
  profile?: PrinterProfile;
  codepage?: PrinterCodepage;
  auto_cut?: boolean;
  cut_type?: PrinterCutType | null;
  open_cash_drawer?: boolean;
  default_copies?: number;
  is_default?: boolean;
  is_active?: boolean;
} & (
  | { connection_type: "net"; address: string; port: number }
  | { connection_type: "usb"; address: string; port?: null }
  | { connection_type: "bluetooth"; address: string; port?: null }
);

export type PrinterUpdatePayload = Partial<{
  name: string;
  connection_type: PrinterConnection;
  address: string;
  port: number | null;
  paper_width: PaperWidth;
  profile: PrinterProfile;
  codepage: PrinterCodepage;
  auto_cut: boolean;
  cut_type: PrinterCutType | null;
  open_cash_drawer: boolean;
  default_copies: number;
  role: PrinterRole;
  is_default: boolean;
  is_active: boolean;
}>;

export type PrinterSetDefaultPayload = {
  role: PrinterRole;
};

export type PrinterTestPayload = {
  copies?: number;
};

export type PrinterReceiptPayload = {
  sale_id: string;
  copies?: number;
  currency?: string;
};

export type PrinterSendTcpPayload = {
  ticket_base64: string;
  address: string;
  port: number;
};

export interface PrinterTarget {
  id: string;
  name: string;
  address: string;
  port: number;
  paper_width: number;
  profile: PrinterProfile;
  codepage: string;
}

export interface PrinterTcpResult {
  success: boolean;
  bytes_sent: number;
  duration_ms: number;
  error?: string;
}

export interface PrinterTestResult extends MessageResponse {
  success: boolean;
  ticket_base64: string;
  ticket_bytes: number;
  printer: PrinterTarget;
}

export interface PrinterProbeResult extends MessageResponse {
  success: boolean;
  ticket_base64: string;
  ticket_bytes: number;
  printer: PrinterTarget;
  indices_tested: number[];
  hint: string;
}

export interface PrinterReceiptResult extends MessageResponse {
  success: boolean;
  job_id: string;
  ticket_base64: string;
  ticket_bytes: number;
  send_result: PrinterTcpResult;
  printer: PrinterTarget;
}

export type PrinterSendTcpResult = MessageResponse & PrinterTcpResult;

export interface AccessibleStore {
  id: string;
  name: string;
  is_primary: boolean;
  role: Role;
  business_id: string;
  business_name: string;
}

export interface BusinessStore extends AccessibleStore {
  is_archived?: boolean;
  archived_at?: string | null;
}

export interface ManagedStore {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  is_primary: boolean;
  business_id: string;
  business_name: string;
}

export type SwitchStorePayload = {
  store_id: string;
};

export type CreateStorePayload = {
  name: string;
  address?: string;
  phone?: string;
};

export type UpdateStorePayload = {
  name?: string;
  address?: string | null;
  phone?: string | null;
};

export type CloneCatalogPayload = {
  from_store_id: string;
};

export type CloneCatalogResponse = {
  created: number;
  skipped: number;
};

export interface ConsolidatedStoreReport {
  store_id: string;
  store_name: string;
  is_primary: boolean;
  is_archived?: boolean;
  total_sales: number;
  total_revenue: number;
  total_expenses: number;
}

export interface ConsolidatedTotals {
  total_sales: number;
  total_revenue: number;
  total_expenses: number;
}

export interface ConsolidatedReport {
  stores: ConsolidatedStoreReport[];
  totals: ConsolidatedTotals;
}

export type ConsolidatedReportQuery = {
  start_date?: string;
  end_date?: string;
};

export type StoreSalesQuery = {
  page?: number;
  limit?: number;
  start_date?: string;
  end_date?: string;
};
