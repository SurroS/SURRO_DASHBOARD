"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
  Wallet as WalletIcon,
  XCircle,
} from "lucide-react";
import ProtectedRoute from "@/components/ProtectedRoute";
import RouteGuard from "@/components/RouteGuard";
import MainLayout from "@/layouts/MainLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { adminService } from "@/lib/api";
import type {
  AgentProfile,
  IntendedParentProfile,
  KycDocument,
  Medical,
  SurrogateProfile,
  User,
} from "@/lib/api/types";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/ui/use-toast";
import MessageUserDialog from "@/components/tickets/MessageUserDialog";
import SuspendUserDialog from "@/components/moderation/SuspendUserDialog";
import { moderationService } from "@/lib/api/moderation";
import { UserSubscriptionCard } from "@/components/subscriptions/SubscriptionManager";
import {
  getRoleLabel,
  getUserName,
  getUserProfilePicture,
  getUserUsername,
} from "@/lib/userDisplay";

function humanizeKey(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function isImageValue(key: string, value: string): boolean {
  if (/^data:image\//i.test(value)) return true;
  if (/\.(png|jpe?g|gif|webp|bmp|svg|avif)(\?|#|$)/i.test(value)) return true;
  return (
    /(picture|image|photo|avatar|gallery|endometrium|upload)/i.test(key) &&
    /^(https?:)?\/\//i.test(value)
  );
}

function FieldValue({ fieldKey, value }: { fieldKey: string; value: unknown }) {
  if (value === null || value === undefined || value === "") {
    return <span className="text-muted-foreground">—</span>;
  }

  if (typeof value === "boolean") {
    return (
      <Badge
        variant="secondary"
        className={
          value
            ? "bg-green-100 text-green-800 border-green-200"
            : "bg-gray-100 text-gray-700 border-gray-200"
        }
      >
        {value ? "Yes" : "No"}
      </Badge>
    );
  }

  if (typeof value === "string") {
    if (/^\d{4}-\d{2}-\d{2}T/.test(value)) {
      return <span>{formatDate(value)}</span>;
    }
    if (/^https?:\/\//i.test(value) || value.startsWith("/")) {
      if (isImageValue(fieldKey, value)) {
        return (
          <a
            href={value}
            target="_blank"
            rel="noreferrer"
            className="block max-w-full"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt={humanizeKey(fieldKey)}
              className="max-h-52 rounded-lg border object-contain"
            />
          </a>
        );
      }
      return (
        <a
          href={value}
          target="_blank"
          rel="noreferrer"
          className="break-all text-primary underline"
        >
          Open file
        </a>
      );
    }
    return <span className="break-words">{value}</span>;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return <span className="text-muted-foreground">—</span>;
    }
    if (value.every((item) => typeof item === "string" || typeof item === "number")) {
      return <span>{value.join(", ")}</span>;
    }
    return (
      <pre className="max-h-52 overflow-auto rounded-md bg-muted p-2 text-xs">
        {JSON.stringify(value, null, 2)}
      </pre>
    );
  }

  if (typeof value === "object") {
    if (Object.keys(value as Record<string, unknown>).length === 0) {
      return <span className="text-muted-foreground">—</span>;
    }
    return (
      <pre className="max-h-52 overflow-auto rounded-md bg-muted p-2 text-xs">
        {JSON.stringify(value, null, 2)}
      </pre>
    );
  }

  return <span>{String(value)}</span>;
}

function DataGrid({
  data,
  exclude = [],
}: {
  data: Record<string, unknown>;
  exclude?: string[];
}) {
  const entries = Object.entries(data).filter(
    ([key]) => !exclude.includes(key)
  );

  if (entries.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No additional data was collected for this section.
      </p>
    );
  }

  return (
    <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {entries.map(([key, value]) => (
        <div key={key} className="min-w-0 space-y-1">
          <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {humanizeKey(key)}
          </dt>
          <dd className="text-sm">
            <FieldValue fieldKey={key} value={value} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

const SURROGATE_FIELDS = [
  "firstName",
  "lastName",
  "userName",
  "countryOfOrigin",
  "aboutMe",
  "dateOfBirth",
  "maritalStatus",
  "height",
  "weight",
  "profilePicture",
  "numberOfChildren",
  "countryOfResidence",
  "stateOfResidence",
  "stateOfOrigin",
  "lga",
  "address",
  "zipCode",
  "phone1",
  "phone2",
  "emergencyContactPhone",
  "emergencyContactRelation",
  "facebookProfile",
  "instagramProfile",
  "twitterProfile",
  "threadsProfile",
  "isAvailable",
  "availabilityStatus",
  "bookedByAgentId",
  "termsAcceptedAt",
  "hasBeenSurrogate",
  "previousPregnancyType",
  "compensationAmount",
  "compensationNegotiable",
  "experienceNotes",
  "enjoymentNotes",
  "experienceLevel",
  "isSubmitted",
  "isApproved",
  "submittedAt",
  "approvedAt",
  "hasVerificationBadge",
  "createdAt",
  "updatedAt",
];

const INTENDED_PARENT_FIELDS = [
  "fullName",
  "userName",
  "profilePicture",
  "countryOfResidence",
  "yearsOfTrying",
  "about",
  "languagesSpoken",
  "referralCode",
  "termsAcceptedAt",
  "isSubmitted",
  "isApproved",
  "submittedAt",
  "approvedAt",
  "createdAt",
  "updatedAt",
];

const AGENT_FIELDS = [
  "userName",
  "fullName",
  "dateOfBirth",
  "location",
  "specialization",
  "country",
  "profilePicture",
  "about",
  "isAvailable",
  "contactLocked",
  "facebookProfile",
  "instagramProfile",
  "twitterProfile",
  "threadsProfile",
  "compensation",
  "negotiable",
  "phone1",
  "phone2",
  "emergencyPhone",
  "publicEmail",
  "state",
  "city",
  "address",
  "languages",
  "services",
  "certifications",
  "additionalDetails",
  "performance",
  "createdAt",
  "updatedAt",
];

const MEDICAL_FIELDS = [
  "genotype",
  "bloodGroup",
  "pregnant",
  "children",
  "caesarean",
  "numberOfCs",
  "hasAllergies",
  "allergies",
  "hasChronicIllness",
  "chronicIllnesses",
  "otherChronicIllness",
  "takesMedication",
  "medications",
  "hadSurgery",
  "surgeries",
  "hasDisability",
  "disabilities",
  "hadMiscarriage",
  "numberOfMiscarriages",
  "medicalReport",
  "endometriumUploadUrl",
  "createdAt",
  "updatedAt",
];

// Keep every expected field visible even when the record/field was never
// filled in, so the detail screen is a complete view with explicit empties.
function withAllFields(
  data: Record<string, unknown> | null | undefined,
  fields: string[]
): Record<string, unknown> {
  const defaults = Object.fromEntries(fields.map((field) => [field, null]));
  return { ...defaults, ...(data ?? {}) };
}

function ProfileCard({
  title,
  profile,
  fields,
  exclude,
}: {
  title: string;
  profile: Record<string, unknown> | null | undefined;
  fields: string[];
  exclude?: string[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <DataGrid data={withAllFields(profile, fields)} exclude={exclude} />
      </CardContent>
    </Card>
  );
}

function MedicalCard({
  medical,
  index,
  total,
}: {
  medical: Medical | null;
  index: number;
  total: number;
}) {
  return (
    <div className="rounded-lg border p-4">
      <h3 className="mb-3 text-sm font-semibold">
        {total > 1 ? `Medical record ${index + 1}` : "Medical information"}
      </h3>
      {!medical && (
        <p className="mb-3 text-sm text-muted-foreground">
          No medical record has been uploaded yet.
        </p>
      )}
      <DataGrid
        data={withAllFields(medical as Record<string, unknown> | null, MEDICAL_FIELDS)}
      />
    </div>
  );
}

function KycDocumentsCard({ documents }: { documents: KycDocument[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>KYC documents ({documents.length})</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {documents.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No KYC documents have been uploaded yet.
          </p>
        )}
        {documents.map((document) => (
          <div key={document.id} className="space-y-3 rounded-lg border p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-medium">{document.type || "Document"}</p>
                <p className="text-sm text-muted-foreground">
                  {document.fullName}
                </p>
              </div>
              <Badge
                variant="secondary"
                className={
                  document.isApproved
                    ? "bg-green-100 text-green-800 border-green-200"
                    : "bg-orange-100 text-orange-800 border-orange-200"
                }
              >
                {document.isApproved ? "Approved" : "Pending"}
              </Badge>
            </div>
            <div className="space-y-1 text-sm">
              <p>
                <span className="text-muted-foreground">ID number: </span>
                {document.idNumber || "—"}
              </p>
              <p>
                <span className="text-muted-foreground">Country: </span>
                {document.country || "—"}
              </p>
              <p>
                <span className="text-muted-foreground">Uploaded: </span>
                {formatDate(document.createdAt)}
              </p>
            </div>
            {document.url &&
              (isImageValue("url", document.url) ? (
                <a
                  href={document.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={document.url}
                    alt={`${document.type} document`}
                    className="max-h-60 w-full rounded-lg border object-contain"
                  />
                </a>
              ) : (
                <a
                  href={document.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-primary underline"
                >
                  Open document
                </a>
              ))}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function GalleryCard({
  images,
}: {
  images: { id: string; url: string }[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Gallery ({images.length})</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {images.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No gallery images have been uploaded yet.
          </p>
        )}
        {images.map((image) => (
          <a
            key={image.id}
            href={image.url}
            target="_blank"
            rel="noreferrer"
            className="block overflow-hidden rounded-lg border"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image.url}
              alt="User gallery"
              className="h-36 w-full object-cover transition-transform hover:scale-105"
            />
          </a>
        ))}
      </CardContent>
    </Card>
  );
}

function UserDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const userId = params?.id;
  const { hasPermission } = useAuth();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState<
    "approve" | "reject" | "verify" | "lift" | null
  >(null);
  const [rejectMessageOpen, setRejectMessageOpen] = useState(false);
  const [messageOpen, setMessageOpen] = useState(false);
  const [suspendOpen, setSuspendOpen] = useState(false);

  const loadUser = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getUser(userId);
      setUser(data);
    } catch {
      setError("Could not load this user. They may have been deleted.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const handleVerify = async () => {
    if (!user || action) return;
    setAction("verify");
    try {
      await adminService.verifyUser(user.id);
      toast({
        title: "User verified",
        description: `${getUserName(user)} is now verified.`,
      });
      await loadUser();
    } catch {
      toast({
        title: "Verification failed",
        description: "Could not verify this user. Please try again.",
        variant: "destructive",
      });
    } finally {
      setAction(null);
    }
  };

  const handleApprove = async () => {
    if (!user || action) return;
    setAction("approve");
    try {
      await adminService.approveUser(user.id);
      toast({
        title: "User approved",
        description: `${getUserName(user)} can now access the platform.`,
      });
      await loadUser();
    } catch (err) {
      const data = (
        err as { response?: { data?: { message?: string } } }
      )?.response?.data;
      toast({
        title: "Approval failed",
        description:
          data?.message ?? "Could not approve this user. Please try again.",
        variant: "destructive",
      });
    } finally {
      setAction(null);
    }
  };

  // Rejection is feedback: it runs when the message is sent (or skipped).
  const rejectWithReason = async (reason?: string) => {
    if (!user) return;
    await adminService.rejectUser(user.id, reason);
    await loadUser();
  };

  const handleLiftSuspension = async () => {
    if (!user || action) return;
    setAction("lift");
    try {
      await moderationService.liftUserSuspension(user.id);
      toast({
        title: "Account reinstated",
        description: `${getUserName(user)} can log in again.`,
      });
      await loadUser();
    } catch {
      toast({
        title: "Could not reinstate",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setAction(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Loading user details...
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={() => router.push("/user-management")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to users
        </Button>
        <div className="flex items-center justify-center rounded-lg border border-red-200 bg-red-50 p-12 text-red-700">
          <AlertCircle className="mr-2 h-5 w-5" />
          {error ?? "User not found"}
        </div>
      </div>
    );
  }

  const picture = getUserProfilePicture(user);
  const username = getUserUsername(user);
  const wallet = user.Wallet ?? user.wallet ?? null;
  const gallery = user.galleryImages ?? user.GalleryImage ?? [];
  const surrogate = user.surrogateProfile as SurrogateProfile | null | undefined;
  const intendedParent =
    user.intendedParentProfile as IntendedParentProfile | null | undefined;
  const agent = user.agentProfile as AgentProfile | null | undefined;
  const medicalList: Medical[] = surrogate
    ? surrogate.Medical && surrogate.Medical.length > 0
      ? surrogate.Medical
      : surrogate.medical
        ? Array.isArray(surrogate.medical)
          ? surrogate.medical
          : [surrogate.medical]
        : []
    : [];
  const canReview =
    hasPermission("user.verify") || hasPermission("approvals.view");
  const canMessage =
    hasPermission("ticket.manage") || hasPermission("messaging.access");
  const canVerify = canReview;
  const readiness = user.approvalReadiness;
  const missing = readiness?.missing ?? [];
  const canApprove = readiness ? readiness.ready : true;
  const rejectDefaultMessage = missing.length
    ? `Hello ${getUserName(user)}, we could not approve your account yet. Still needed:\n${missing
        .map((m) => `- ${m.label}: ${m.hint}`)
        .join("\n")}\n\nReply here once updated and we will review again.`
    : `Hello ${getUserName(user)}, after reviewing your account we were unable to approve it at this time. Please reply here with any questions or updated information.`;

  const accountData: Record<string, unknown> = {
    id: user.id,
    email: user.email,
    username,
    role: getRoleLabel(user.role),
    name: user.name,
    phone: user.phone,
    address: user.address,
    isVerified: user.isVerified,
    isApproved: user.isApproved,
    kycStatus: user.kycStatus,
    isOnline: user.isOnline,
    lastSeen: user.lastSeen,
    referralCode: user.referralCode,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  return (
    <div className="space-y-6">
      <MessageUserDialog
        open={rejectMessageOpen}
        onOpenChange={setRejectMessageOpen}
        userId={user.id}
        userName={getUserName(user)}
        title="Tell the user what is missing"
        description={`${getUserName(user)} will be told why they are not approved yet and can reply in the thread. Sending also records the rejection.`}
        subject="Update on your account review"
        defaultMessage={rejectDefaultMessage}
        skipLabel="Reject without message"
        onBeforeSend={(text) => rejectWithReason(text)}
        onSkip={() => rejectWithReason()}
        onSent={(id) => router.push(`/tickets?ticket=${id}`)}
      />
      <MessageUserDialog
        open={messageOpen}
        onOpenChange={setMessageOpen}
        userId={user.id}
        userName={getUserName(user)}
        title={`Message ${getUserName(user)}`}
        subject="Message from Surro support"
        onSent={(id) => router.push(`/tickets?ticket=${id}`)}
      />
      <SuspendUserDialog
        open={suspendOpen}
        onOpenChange={setSuspendOpen}
        userId={user.id}
        userName={getUserName(user)}
        onSuspended={loadUser}
      />
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex items-start gap-4">
          <Button
            variant="outline"
            size="icon"
            aria-label="Back to users"
            onClick={() => router.push("/user-management")}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          {picture ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={picture}
              alt={getUserName(user)}
              className="h-20 w-20 rounded-full border object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-2xl font-semibold text-primary">
              {getUserName(user).charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-2xl font-bold">{getUserName(user)}</h1>
            {username && (
              <p className="text-sm text-muted-foreground">@{username}</p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{getRoleLabel(user.role)}</Badge>
              <Badge
                variant="secondary"
                className={
                  user.isApproved
                    ? "bg-green-100 text-green-800 border-green-200"
                    : "bg-orange-100 text-orange-800 border-orange-200"
                }
              >
                {user.isApproved ? "Approved" : "Pending approval"}
              </Badge>
              <Badge
                variant="secondary"
                className={
                  user.isVerified
                    ? "bg-green-100 text-green-800 border-green-200"
                    : "bg-gray-100 text-gray-700 border-gray-200"
                }
              >
                {user.isVerified ? "Verified" : "Not verified"}
              </Badge>
              <Badge variant="outline">KYC: {user.kycStatus}</Badge>
              {user.isSuspended && (
                <Badge
                  variant="secondary"
                  className="bg-red-100 text-red-800 border-red-200"
                >
                  Suspended
                  {user.suspendedUntil
                    ? ` until ${new Date(user.suspendedUntil).toLocaleDateString()}`
                    : ""}
                </Badge>
              )}
            </div>
            {!user.isApproved && missing.length > 0 && (
              <div className="mt-3 rounded-md border border-orange-200 bg-orange-50 p-3 text-sm text-orange-900">
                <p className="font-medium">
                  Approval is locked. Still missing:
                </p>
                <ul className="mt-1 list-disc pl-5">
                  {missing.map((m) => (
                    <li key={m.key}>{m.label}</li>
                  ))}
                </ul>
                <p className="mt-1 text-xs">
                  Use Reject to tell the user what to fix.
                </p>
              </div>
            )}
            {!user.isApproved && user.rejectionReason && (
              <p className="mt-2 text-sm text-muted-foreground">
                Last note sent: {user.rejectionReason}
              </p>
            )}
            {user.isSuspended && user.suspensionReason && (
              <p className="mt-2 text-sm text-red-700">
                Suspension reason: {user.suspensionReason}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canMessage && (
            <Button variant="outline" onClick={() => setMessageOpen(true)}>
              <MessageSquare className="mr-2 h-4 w-4" />
              Message user
            </Button>
          )}
          {!user.isApproved && canReview && (
            <>
              <Button
                onClick={handleApprove}
                disabled={action !== null || !canApprove}
                title={
                  canApprove
                    ? undefined
                    : `Missing: ${missing.map((m) => m.label).join(", ")}`
                }
                className="bg-green-600 text-white hover:bg-green-700"
              >
                {action === "approve" ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                )}
                Approve
              </Button>
              <Button
                variant="destructive"
                onClick={() => setRejectMessageOpen(true)}
                disabled={action !== null}
              >
                <XCircle className="mr-2 h-4 w-4" />
                Reject
              </Button>
            </>
          )}
          {canReview &&
            user.role !== "ADMIN" &&
            (user.isSuspended ? (
              <Button
                variant="outline"
                onClick={handleLiftSuspension}
                disabled={action !== null}
              >
                {action === "lift" && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Reinstate
              </Button>
            ) : (
              <Button
                variant="outline"
                className="border-red-300 text-red-700"
                onClick={() => setSuspendOpen(true)}
                disabled={action !== null}
              >
                <Ban className="mr-2 h-4 w-4" />
                Suspend
              </Button>
            ))}
          {canVerify && (
            <Button
              onClick={handleVerify}
              disabled={action !== null || user.isVerified}
            >
              {action === "verify" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <BadgeCheck className="mr-2 h-4 w-4" />
              )}
              {user.isVerified ? "Verified" : "Verify user"}
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <Mail className="h-5 w-5 text-muted-foreground" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Email</p>
              <p className="truncate text-sm">{user.email || "—"}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <Phone className="h-5 w-5 text-muted-foreground" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Phone</p>
              <p className="truncate text-sm">{user.phone || "—"}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <Calendar className="h-5 w-5 text-muted-foreground" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Joined</p>
              <p className="truncate text-sm">
                {user.createdAt ? formatDate(user.createdAt) : "—"}
              </p>
            </div>
          </CardContent>
        </Card>
        {user.address && (
          <Card className="md:col-span-2">
            <CardContent className="flex items-center gap-3 p-4">
              <MapPin className="h-5 w-5 text-muted-foreground" />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Address</p>
                <p className="text-sm">{user.address}</p>
              </div>
            </CardContent>
          </Card>
        )}
        {wallet && (
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <WalletIcon className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Wallet</p>
                <p className="text-sm font-medium">
                  {wallet.currency} {wallet.balance.toLocaleString()}
                </p>
              </div>
            </CardContent>
          </Card>
        )}
        {user.role !== "ADMIN" && (
          <div className="md:col-span-3">
            <UserSubscriptionCard userId={user.id} canManage={canReview} />
          </div>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" />
            Account data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <DataGrid data={accountData} />
        </CardContent>
      </Card>

      {(surrogate || user.role === "SURROGATE") && (
        <ProfileCard
          title="Surrogate profile"
          profile={surrogate as unknown as Record<string, unknown>}
          fields={SURROGATE_FIELDS}
          exclude={["Medical", "medical"]}
        />
      )}
      {(surrogate || user.role === "SURROGATE") &&
        (medicalList.length > 0 ? (
          medicalList.map((medical, index) => (
            <MedicalCard
              key={medical.id ?? `medical-${index}`}
              medical={medical}
              index={index}
              total={medicalList.length}
            />
          ))
        ) : (
          <MedicalCard medical={null} index={0} total={1} />
        ))}

      {(intendedParent || user.role === "INTENDED_PARENT") && (
        <ProfileCard
          title="Intended parent profile"
          profile={intendedParent as unknown as Record<string, unknown>}
          fields={INTENDED_PARENT_FIELDS}
        />
      )}
      {(agent || user.role === "AGENT") && (
        <ProfileCard
          title="Agent profile"
          profile={agent as unknown as Record<string, unknown>}
          fields={AGENT_FIELDS}
        />
      )}
      <KycDocumentsCard documents={user.kycDocuments ?? []} />
      <GalleryCard
        images={gallery.map((image) => ({ id: image.id, url: image.url }))}
      />
    </div>
  );
}

export default function UserDetailPage() {
  return (
    <ProtectedRoute>
      <RouteGuard>
        <MainLayout>
          <UserDetailContent />
        </MainLayout>
      </RouteGuard>
    </ProtectedRoute>
  );
}
