/* Reports resource: the operational dashboard aggregates and the financial
   report for an optional date range. */

import { apiRequest } from "./client";
import type { DashboardReports, FinancialReport, FinancialReportQuery } from "./types";

export const reportsApi = {
  dashboard(): Promise<DashboardReports> {
    return apiRequest<DashboardReports>("/reports/dashboard");
  },

  financial(query: FinancialReportQuery = {}): Promise<FinancialReport> {
    return apiRequest<FinancialReport>("/reports/financial", { query });
  },
};
