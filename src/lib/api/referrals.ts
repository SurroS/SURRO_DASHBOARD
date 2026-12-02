import apiClient from "./client";

export type ReferralStatus = "PENDING" | "QUALIFIED" | "REWARDED" | "INVALID";

export interface ReferralUser {
  id: string;
  email: string | null;
  name: string | null;
  role: string;
}

export interface Referral {
  id: string;
  status: ReferralStatus;
  rewardType: string;
  createdAt: string;
  qualifiedAt?: string | null;
  rewardedAt?: string | null;
  rewardAmount?: number | null;
  qualifyingEvent?: string | null;
  referrer: ReferralUser;
  referredUser: ReferralUser;
}

export interface ReferralStats {
  total: number;
  active: number;
  rewarded: number;
  pending: number;
  qualified: number;
  totalRewardsPaid: number;
  rewardAmount: number;
  rewardCurrency: string;
  topReferrers: { id: string; name: string; email: string; referrals: number }[];
}

export interface ReferralCampaign {
  id: string;
  name: string;
  type: string;
  budget?: number | null;
  targetAudience?: string | null;
  isActive: boolean;
  createdAt: string;
}

interface Paged<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const referralService = {
  list: (params: { page?: number; limit?: number; status?: ReferralStatus }) =>
    apiClient
      .get<Paged<Referral>>("/admin/referrals", { params })
      .then((r) => r.data),

  stats: () =>
    apiClient.get<ReferralStats>("/admin/referrals/stats").then((r) => r.data),

  update: (id: string, data: { status?: ReferralStatus }) =>
    apiClient.patch<Referral>(`/admin/referrals/${id}`, data).then((r) => r.data),

  campaigns: (params: { page?: number; limit?: number } = {}) =>
    apiClient
      .get<Paged<ReferralCampaign>>("/admin/referrals/campaigns", { params })
      .then((r) => r.data),

  createCampaign: (data: {
    name: string;
    type: string;
    budget?: number;
    targetAudience?: string;
  }) =>
    apiClient
      .post<ReferralCampaign>("/admin/referrals/campaigns", data)
      .then((r) => r.data),

  setCampaignActive: (id: string, isActive: boolean) =>
    apiClient
      .patch<ReferralCampaign>(`/admin/referrals/campaigns/${id}`, { isActive })
      .then((r) => r.data),
};
