import type { User } from "@/lib/api/types";

export const USER_ROLE_LABELS: Record<string, string> = {
  SURROGATE: "Surrogate",
  INTENDED_PARENT: "Intended Parent",
  AGENT: "Agent",
  LAWYER: "Lawyer",
  CLINIC: "Clinic",
  ADMIN: "Admin",
};

export function getUserName(user: User): string {
  if (typeof user.name === "string" && user.name.trim()) {
    return user.name;
  }
  const surrogate = user.surrogateProfile;
  if (surrogate?.firstName) {
    return `${surrogate.firstName} ${surrogate.lastName || ""}`.trim();
  }
  if (user.intendedParentProfile?.fullName) {
    return user.intendedParentProfile.fullName;
  }
  if (user.agentProfile?.fullName) {
    return user.agentProfile.fullName;
  }
  return user.email?.split("@")[0] || "Unknown";
}

export function getUserUsername(user: User): string | null {
  return (
    user.surrogateProfile?.userName ||
    user.intendedParentProfile?.userName ||
    user.agentProfile?.userName ||
    null
  );
}

export function getUserSearchText(user: User): string {
  return [
    getUserName(user),
    getUserUsername(user),
    user.email,
    user.phone,
    user.role,
  ]
    .filter((value): value is string => typeof value === "string" && !!value)
    .join(" ")
    .toLowerCase();
}

export function getUserProfilePicture(user: User): string | null {
  return (
    user.profilePictureUrl ||
    user.surrogateProfile?.profilePicture ||
    user.intendedParentProfile?.profilePicture ||
    user.agentProfile?.profilePicture ||
    null
  );
}

export function getRoleLabel(role: string): string {
  return USER_ROLE_LABELS[role] ?? role.replace(/_/g, " ");
}
