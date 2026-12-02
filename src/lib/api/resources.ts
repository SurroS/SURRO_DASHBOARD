import apiClient from "./client";

export type ResourceType = "article" | "video" | "pdf";

export interface Resource {
  id: string;
  title: string;
  author: string;
  category: string;
  categoryColor?: string | null;
  type: ResourceType;
  sourceUrl?: string | null;
  videoId?: string | null;
  thumbnail?: string | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface ResourcePayload {
  title: string;
  author: string;
  category: string;
  type: ResourceType;
  sourceUrl?: string;
  thumbnail?: string;
  categoryColor?: string;
  isPublished: boolean;
}

export const resourceService = {
  list: (params?: { category?: string }) =>
    apiClient
      .get<{ data: Resource[]; categories: string[] }>("/resources", {
        params,
      })
      .then((r) => r.data),

  listAdmin: () =>
    apiClient
      .get<Resource[]>("/admin/resources")
      .then((r) => r.data),

  create: (data: ResourcePayload) =>
    apiClient.post<Resource>("/admin/resources", data).then((r) => r.data),

  update: (id: string, data: Partial<ResourcePayload>) =>
    apiClient
      .patch<Resource>(`/admin/resources/${id}`, data)
      .then((r) => r.data),

  remove: (id: string) =>
    apiClient.delete<{ success: boolean }>(`/admin/resources/${id}`).then((r) => r.data),
};