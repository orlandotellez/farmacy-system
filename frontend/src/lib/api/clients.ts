/* Clients resource: paginated listing, purchase history and CRUD. */

import { apiRequest, type Paginated } from "./client";
import type {
  Client,
  ClientHistoryEntry,
  ClientPayload,
  ClientQuery,
  ClientUpdatePayload,
  MessageResponse,
} from "./types";

export const clientsApi = {
  list(query: ClientQuery = {}): Promise<Paginated<Client>> {
    return apiRequest<Paginated<Client>>("/clients", { query });
  },

  getById(id: string): Promise<Client> {
    return apiRequest<Client>(`/clients/${encodeURIComponent(id)}`);
  },

  getHistory(id: string): Promise<ClientHistoryEntry> {
    return apiRequest<ClientHistoryEntry>(`/clients/${encodeURIComponent(id)}/history`);
  },

  create(payload: ClientPayload): Promise<Client> {
    return apiRequest<Client>("/clients", { method: "POST", body: payload });
  },

  update(id: string, payload: ClientUpdatePayload): Promise<Client> {
    return apiRequest<Client>(`/clients/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: payload,
    });
  },

  remove(id: string): Promise<MessageResponse> {
    return apiRequest<MessageResponse>(`/clients/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};
