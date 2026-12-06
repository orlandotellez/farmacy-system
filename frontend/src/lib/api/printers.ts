/* Printers resource: store printer configuration, ESC/POS test tickets,
   codepage probing, receipt printing and raw TCP delivery. */

import { apiRequest } from "./client";
import type {
  MessageResponse,
  Printer,
  PrinterList,
  PrinterPayload,
  PrinterProbeResult,
  PrinterReceiptPayload,
  PrinterReceiptResult,
  PrinterSendTcpPayload,
  PrinterSendTcpResult,
  PrinterSetDefaultPayload,
  PrinterTestPayload,
  PrinterTestResult,
  PrinterUpdatePayload,
} from "./types";

export const printersApi = {
  list(): Promise<PrinterList> {
    return apiRequest<PrinterList>("/printers");
  },

  getById(id: string): Promise<Printer> {
    return apiRequest<Printer>(`/printers/${encodeURIComponent(id)}`);
  },

  create(payload: PrinterPayload): Promise<Printer> {
    return apiRequest<Printer>("/printers", { method: "POST", body: payload });
  },

  update(id: string, payload: PrinterUpdatePayload): Promise<Printer> {
    return apiRequest<Printer>(`/printers/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: payload,
    });
  },

  remove(id: string): Promise<MessageResponse> {
    return apiRequest<MessageResponse>(`/printers/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },

  test(id: string, payload: PrinterTestPayload = {}): Promise<PrinterTestResult> {
    return apiRequest<PrinterTestResult>(`/printers/${encodeURIComponent(id)}/test`, {
      method: "POST",
      body: payload,
    });
  },

  probe(id: string): Promise<PrinterProbeResult> {
    return apiRequest<PrinterProbeResult>(`/printers/${encodeURIComponent(id)}/probe`, {
      method: "POST",
    });
  },

  setDefault(id: string, payload: PrinterSetDefaultPayload): Promise<Printer> {
    return apiRequest<Printer>(`/printers/${encodeURIComponent(id)}/set-default`, {
      method: "POST",
      body: payload,
    });
  },

  printReceipt(id: string, payload: PrinterReceiptPayload): Promise<PrinterReceiptResult> {
    return apiRequest<PrinterReceiptResult>(
      `/printers/${encodeURIComponent(id)}/print-receipt`,
      { method: "POST", body: payload },
    );
  },

  sendTcp(payload: PrinterSendTcpPayload): Promise<PrinterSendTcpResult> {
    return apiRequest<PrinterSendTcpResult>("/printers/send-tcp", {
      method: "POST",
      body: payload,
    });
  },
};
