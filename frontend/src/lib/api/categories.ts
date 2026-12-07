/* Categories resource: simple selector list, paginated listing and CRUD. */

import { apiRequest, type Paginated } from "./client";
import type {
  Category,
  CategoryPayload,
  CategoryQuery,
  CategorySimple,
  CategoryUpdatePayload,
  MessageResponse,
} from "./types";

export const categoriesApi = {
  list(query: CategoryQuery = {}): Promise<Paginated<Category>> {
    return apiRequest<Paginated<Category>>("/categories/paginated", { query });
  },

  listSimple(): Promise<CategorySimple[]> {
    return apiRequest<CategorySimple[]>("/categories");
  },

  getById(id: string): Promise<Category> {
    return apiRequest<Category>(`/categories/${encodeURIComponent(id)}`);
  },

  create(payload: CategoryPayload): Promise<Category> {
    return apiRequest<Category>("/categories", { method: "POST", body: payload });
  },

  update(id: string, payload: CategoryUpdatePayload): Promise<Category> {
    return apiRequest<Category>(`/categories/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: payload,
    });
  },

  remove(id: string): Promise<MessageResponse> {
    return apiRequest<MessageResponse>(`/categories/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};
