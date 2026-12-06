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
