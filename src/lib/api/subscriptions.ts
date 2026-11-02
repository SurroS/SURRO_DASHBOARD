import apiClient from "./client";

export interface UserSubscription {
  id: string;
  userId: string;
  planId: string;
  startedAt: string;
  expiresAt: string;
  isActive: boolean;
  isAutoRenew: boolean;
  source: string;
  note?: string | null;
  grantedById?: string | null;
  cancelledAt?: string | null;
  plan: { id: string; name: string; interval: string };
  user?: { id: string; email: string | null; name: string | null; role: string };
}

export interface SubscriptionList {
  data: UserSubscription[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  activeCount: number;
}

export type SubscriptionStatusFilter = "all" | "active" | "expired" | "cancelled";

export const subscriptionService = {
  list: (params: {
    page?: number;
    limit?: number;
    status?: SubscriptionStatusFilter;
    search?: string;
  }) =>
    apiClient
      .get<SubscriptionList>("/admin/subscriptions", {
        params: {
          ...params,
          status: params.status === "all" ? undefined : params.status,
        },
      })
      .then((r) => r.data),

  forUser: (userId: string) =>
    apiClient
      .get<{ subscriptions: UserSubscription[] }>(
        `/admin/subscriptions/user/${userId}`
      )
      .then((r) => r.data),

  grant: (data: {
    userId: string;
    planId: string;
    durationDays?: number;
    expiresAt?: string;
    note?: string;
  }) =>
    apiClient
      .post<UserSubscription>("/admin/subscriptions/grant", data)
      .then((r) => r.data),

  update: (
    id: string,
    data: {
      expiresAt?: string;
      isActive?: boolean;
      isAutoRenew?: boolean;
      note?: string;
    }
  ) =>
    apiClient
      .patch<UserSubscription>(`/admin/subscriptions/${id}`, data)
      .then((r) => r.data),
};
