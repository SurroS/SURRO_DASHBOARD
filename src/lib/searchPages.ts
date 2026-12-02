export interface SearchablePage {
  label: string;
  href: string;
  description: string;
  keywords: string[];
}

export const SEARCHABLE_PAGES: SearchablePage[] = [
  {
    label: "User Management",
    href: "/user-management",
    description: "Search and review all platform users",
    keywords: ["user", "users", "surrogate", "parent", "clinic", "agent", "lawyer", "account", "member"],
  },
  {
    label: "Manual Approvals",
    href: "/user-management/approvals",
    description: "Review pending account applications",
    keywords: ["approval", "approve", "pending", "application", "review"],
  },
  {
    label: "Suspensions",
    href: "/user-management/suspensions",
    description: "Suspended accounts and enforcement",
    keywords: ["suspend", "suspension", "banned", "restricted"],
  },
  {
    label: "Flagged Accounts",
    href: "/user-management/flagged-accounts",
    description: "Accounts under investigation",
    keywords: ["flag", "flagged", "report", "investigation", "risk"],
  },
  {
    label: "Employee Management",
    href: "/employee-management",
    description: "Staff directory and employee records",
    keywords: ["employee", "staff", "team", "hr", "personnel"],
  },
  {
    label: "Tickets",
    href: "/tickets",
    description: "Support tickets and conversations",
    keywords: ["ticket", "support", "help", "issue", "conversation"],
  },
  {
    label: "Resources",
    href: "/resources",
    description: "Articles, PDFs, images and YouTube videos shared with users",
    keywords: ["resource", "resources", "pdf", "video", "youtube", "image", "bucket", "document", "visibility"],
  },
  {
    label: "Subscriptions",
    href: "/subscriptions",
    description: "Plans, billing and payment history",
    keywords: ["subscription", "plan", "billing", "payment", "finance", "invoice", "wallet"],
  },
  {
    label: "Analytics",
    href: "/analytics",
    description: "Platform metrics and reports",
    keywords: ["analytics", "report", "metric", "statistics", "growth", "revenue"],
  },
  {
    label: "Referrals",
    href: "/referrals",
    description: "Referral campaigns and payouts",
    keywords: ["referral", "campaign", "marketer", "payout", "promo"],
  },
  {
    label: "Audit Logs",
    href: "/audit-logs",
    description: "Admin activity and audit trail",
    keywords: ["audit", "log", "activity", "history", "compliance"],
  },
  {
    label: "Notifications",
    href: "/notifications",
    description: "Sent notifications and broadcasts",
    keywords: ["notification", "broadcast", "message", "alert", "announcement"],
  },
  {
    label: "Settings",
    href: "/settings",
    description: "Dashboard and account settings",
    keywords: ["setting", "settings", "profile", "preferences", "account"],
  },
];

export function matchesPage(page: SearchablePage, query: string): boolean {
  const haystack = `${page.label} ${page.description} ${page.keywords.join(" ")}`.toLowerCase();
  return haystack.includes(query);
}
