/* Users resource: admin-only CRUD over the store's staff accounts. */

import { apiRequest, type Paginated } from "./client";
import type {
  MessageResponse,
  User,
  UserPayload,
  UserQuery,
  UserUpdatePayload,
} from "./types";

export const usersApi = {
  list(query: UserQuery = {}): Promise<Paginated<User>> {
    return apiRequest<Paginated<User>>("/users", { query });
  },

  getById(id: string): Promise<User> {
    return apiRequest<User>(`/users/${encodeURIComponent(id)}`);
  },

  create(payload: UserPayload): Promise<User> {
    return apiRequest<User>("/users", { method: "POST", body: payload });
  },

  update(id: string, payload: UserUpdatePayload): Promise<User> {
    return apiRequest<User>(`/users/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: payload,
    });
  },

  remove(id: string): Promise<MessageResponse> {
    return apiRequest<MessageResponse>(`/users/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};
