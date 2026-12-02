export enum UserRole {
  SURROGATE = "SURROGATE",
  INTENDED_PARENT = "INTENDED_PARENT",
  AGENT = "AGENT",
  LAWYER = "LAWYER",
  ADMIN = "ADMIN",
  CLINIC = "CLINIC",
}

// Admin dashboard sub-roles (8 roles used by RBAC).
// Server returns platform `role: "ADMIN"` plus `adminRole: "super_admin"` etc.
// Null for non-admin users. Values are lowercase to match the API contract.
export type AdminRole =
  | "super_admin"
  | "general_admin"
  | "compliance_admin"
  | "support_admin"
  | "finance_admin"
  | "security_admin"
  | "investor_admin"
  | "marketing_admin";

export interface User {
  id: string;
  email: string | null;
  role: UserRole;
  adminRole?: AdminRole | null;
  name?: string | null;
  phone?: string | null;
  address?: string | null;
  isVerified: boolean;
  isApproved: boolean;
  rejectionReason?: string | null;
  isSuspended?: boolean;
  suspendedUntil?: string | null;
  suspensionReason?: string | null;
  approvalReadiness?: ApprovalReadiness;
  isOnline?: boolean;
  lastSeen?: string | null;
  profilePictureUrl?: string | null;
  kycStatus: KycStatus;
  referralCode: string;
  createdAt: string;
  updatedAt: string;
  surrogateProfile?: SurrogateProfile | null;
  intendedParentProfile?: IntendedParentProfile | null;
  agentProfile?: AgentProfile | null;
  kycDocuments?: KycDocument[];
  galleryImages?: GalleryImage[];
  GalleryImage?: GalleryImage[];
  // Server returns the wallet relation capitalised; keep both for compatibility.
  Wallet?: Wallet | null;
  wallet?: Wallet | null;
}

export interface ApprovalCheck {
  key: "email" | "phone" | "name" | "kyc";
  label: string;
  met: boolean;
  hint: string;
}

export interface ApprovalReadiness {
  ready: boolean;
  checks: ApprovalCheck[];
  missing: ApprovalCheck[];
}

export type KycStatus = "NOT_STARTED" | "PENDING" | "APPROVED" | "REJECTED";

export interface SurrogateProfile {
  id: string;
  userId?: string;
  firstName?: string | null;
  lastName?: string | null;
  userName?: string | null;
  countryOfOrigin?: string | null;
  aboutMe?: string | null;
  dateOfBirth?: string | null;
  maritalStatus?: string | null;
  height?: string | null;
  weight?: string | null;
  profilePicture?: string | null;
  numberOfChildren?: number | null;
  countryOfResidence?: string | null;
  stateOfResidence?: string | null;
  stateOfOrigin?: string | null;
  lga?: string | null;
  address?: string | null;
  zipCode?: string | null;
  phone1?: string | null;
  phone2?: string | null;
  emergencyContactPhone?: string | null;
  emergencyContactRelation?: string | null;
  facebookProfile?: string | null;
  instagramProfile?: string | null;
  twitterProfile?: string | null;
  threadsProfile?: string | null;
  isAvailable: boolean;
  availabilityStatus?: string | null;
  bookedByAgentId?: string | null;
  termsAcceptedAt?: string | null;
  hasBeenSurrogate?: boolean | null;
  previousPregnancyType?: string | null;
  compensationAmount?: number | null;
  compensationNegotiable?: boolean | null;
  experienceNotes?: string | null;
  enjoymentNotes?: string | null;
  experienceLevel?: string | null;
  isSubmitted?: boolean;
  isApproved?: boolean;
  submittedAt?: string | null;
  approvedAt?: string | null;
  hasVerificationBadge: boolean;
  createdAt?: string;
  updatedAt?: string;
  // Server relation is named `Medical`; `medical` kept for older payloads.
  Medical?: Medical[] | null;
  medical?: Medical | Medical[] | null;
}

export interface Medical {
  id?: string;
  surrogateProfileId?: string;
  genotype?: string | null;
  bloodGroup?: string | null;
  pregnant?: string | boolean | null;
  children?: number | null;
  caesarean?: string | boolean | null;
  numberOfCs?: number | null;
  hasAllergies?: string | boolean | null;
  allergies?: string | null;
  hasChronicIllness?: string | boolean | null;
  chronicIllnesses?: string[];
  otherChronicIllness?: string | null;
  takesMedication?: string | boolean | null;
  medications?: string | null;
  hadSurgery?: string | boolean | null;
  surgeries?: string | null;
  hasDisability?: string | boolean | null;
  disabilities?: string | null;
  hadMiscarriage?: string | boolean | null;
  numberOfMiscarriages?: number | null;
  medicalReport?: string | null;
  endometriumUploadUrl?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface IntendedParentProfile {
  id: string;
  userId?: string;
  fullName?: string | null;
  userName?: string | null;
  profilePicture?: string | null;
  countryOfResidence?: string | null;
  yearsOfTrying?: number | string | null;
  about?: string | null;
  languagesSpoken?: string[];
  referralCode?: string | null;
  termsAcceptedAt?: string | null;
  isSubmitted?: boolean;
  isApproved?: boolean;
  submittedAt?: string | null;
  approvedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface AgentProfile {
  id: string;
  userId?: string;
  userName?: string | null;
  fullName?: string | null;
  dateOfBirth?: string | null;
  location?: string | null;
  specialization?: string | null;
  country?: string | null;
  profilePicture?: string | null;
  about?: string | null;
  isAvailable: boolean;
  contactLocked: boolean;
  compensation?: string | number | null;
  negotiable?: string | boolean | null;
  phone1?: string | null;
  phone2?: string | null;
  emergencyPhone?: string | null;
  publicEmail?: string | null;
  state?: string | null;
  city?: string | null;
  address?: string | null;
  languages: string[];
  services: string[];
  certifications?: Record<string, unknown> | null;
  additionalDetails?: Record<string, unknown> | null;
  performance?: Record<string, unknown> | null;
  facebookProfile?: string | null;
  instagramProfile?: string | null;
  twitterProfile?: string | null;
  threadsProfile?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface KycDocument {
  id: string;
  fullName: string;
  idNumber: string;
  country: string;
  url: string;
  type: string;
  userId: string;
  isApproved: boolean;
  createdAt: string;
}

export interface GalleryImage {
  id: string;
  url: string;
  userId: string;
  createdAt: string;
}

export interface Wallet {
  id: string;
  userId: string;
  balance: number;
  currency: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  interval: string;
  isActive: boolean;
  productId?: string | null;
  regions: PlanRegion[];
}

export interface PlanRegion {
  id: string;
  region: string;
  currency: string;
  price: number;
  symbol?: string | null;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface MessageResponse {
  message: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// Server GET /admin/users returns top-level totals, not `meta`:
// `{ data, users?, total, page, limit, totalPages }`.
// This type models the wire shape; use `normalizePaginatedResponse` to
// convert either shape into `PaginatedResponse<T>`.
export interface AdminUsersResponse<T> {
  data: T[];
  users?: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Distinct admin identity: platform user + validated dashboard sub-role.
export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  permissions: string[];
}

export interface SubscriptionPlanWithRegions extends SubscriptionPlan {
  description?: string | null;
  role?: string | null;
  intervalCount?: number | null;
  features?: PlanFeature[];
  regions: PlanRegion[];
}

export interface PlanFeature {
  // F08/F14: the server returns JSON features `{key,label,enabled}` with no
  // guaranteed `id` — key on `key`, fall back to `id` only when present.
  id?: string;
  key: string;
  label: string;
  enabled: boolean;
}

export interface ApiError {
  statusCode: number;
  message: string | string[];
  error?: string;
}
