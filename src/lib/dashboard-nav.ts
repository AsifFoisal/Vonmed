import type { LucideIcon } from "lucide-react";
import {
  BadgeCheck,
  Bookmark,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  Layers,
  Receipt,
  Sparkles,
  Stethoscope,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import type { Role } from "@/types/api";

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Short line shown in tooltips / accessibility descriptions. */
  hint?: string;
}

export interface DashboardNavSection {
  title: string;
  items: DashboardNavItem[];
}

export interface DashboardWorkspaceMeta {
  /** Label shown under the logo, e.g. "Patient workspace". */
  label: string;
  /** One-line explanation of what the workspace is for. */
  tagline: string;
  icon: LucideIcon;
  rootHref: string;
}

export const DASHBOARD_WORKSPACE: Record<Role, DashboardWorkspaceMeta> = {
  user: {
    label: "Patient workspace",
    tagline: "Bookings, payments and saved care",
    icon: UserRound,
    rootHref: "/dashboard/patient",
  },
  operator: {
    label: "Doctor workspace",
    tagline: "Schedule, queue and earnings",
    icon: Stethoscope,
    rootHref: "/dashboard/operator",
  },
  admin: {
    label: "Admin console",
    tagline: "Verification, users and platform records",
    icon: BadgeCheck,
    rootHref: "/dashboard/admin",
  },
};

/**
 * Role-specific sidebar navigation. Every link points at a real page that
 * exists in this app — no placeholder routes.
 */
export function dashboardNavSections(
  role: Role,
  userId?: string | null
): DashboardNavSection[] {
  if (role === "operator") {
    return [
      {
        title: "Practice",
        items: [
          {
            label: "Overview",
            href: "/dashboard/operator",
            icon: LayoutDashboard,
            hint: "Practice summary and charts",
          },
          {
            label: "My Schedule",
            href: "/dashboard/operator/schedule",
            icon: CalendarClock,
            hint: "Publish and edit consultation slots",
          },
          {
            label: "Patient Queue",
            href: "/dashboard/operator/patients",
            icon: ClipboardList,
            hint: "Consultations, attendance and prescriptions",
          },
          {
            label: "Earnings",
            href: "/dashboard/operator/earnings",
            icon: Wallet,
            hint: "Consultation revenue and payments",
          },
        ],
      },
      {
        title: "Account",
        items: [
          ...(userId
            ? [
                {
                  label: "Public Profile",
                  href: `/doctors/${userId}`,
                  icon: Stethoscope,
                  hint: "How patients see your profile",
                },
              ]
            : []),
          {
            label: "Profile & Credentials",
            href: "/profile",
            icon: UserRound,
            hint: "Personal details, password and BMDC credentials",
          },
        ],
      },
    ];
  }

  if (role === "admin") {
    return [
      {
        title: "Operations",
        items: [
          {
            label: "Overview",
            href: "/dashboard/admin",
            icon: LayoutDashboard,
            hint: "Platform summary and charts",
          },
          {
            label: "Doctor Verification",
            href: "/dashboard/admin/doctors",
            icon: BadgeCheck,
            hint: "Review BMDC credentials and badges",
          },
          {
            label: "Users",
            href: "/dashboard/admin/users",
            icon: Users,
            hint: "Roles, accounts and suspensions",
          },
        ],
      },
      {
        title: "Records",
        items: [
          {
            label: "Appointments",
            href: "/dashboard/admin/appointments",
            icon: CalendarDays,
            hint: "Every booking across the platform",
          },
          {
            label: "Transactions",
            href: "/dashboard/admin/transactions",
            icon: Receipt,
            hint: "SSLCommerz payment records",
          },
          {
            label: "Departments",
            href: "/dashboard/admin/departments",
            icon: Layers,
            hint: "Specialty catalogue management",
          },
        ],
      },
      {
        title: "Account",
        items: [
          {
            label: "My Profile",
            href: "/profile",
            icon: UserRound,
            hint: "Personal details and password",
          },
        ],
      },
    ];
  }

  return [
    {
      title: "Care",
      items: [
        {
          label: "Overview",
          href: "/dashboard/patient",
          icon: LayoutDashboard,
          hint: "Your health bookings at a glance",
        },
        {
          label: "My Appointments",
          href: "/dashboard/patient/appointments",
          icon: CalendarDays,
          hint: "Upcoming, completed and cancelled visits",
        },
        {
          label: "Saved Specialists",
          href: "/dashboard/patient/saved",
          icon: Bookmark,
          hint: "Consultants you bookmarked",
        },
      ],
    },
    {
      title: "Billing",
      items: [
        {
          label: "Payment History",
          href: "/dashboard/patient/payments",
          icon: CreditCard,
          hint: "Receipts and SSLCommerz transactions",
        },
      ],
    },
    {
      title: "Explore",
      items: [
        {
          label: "Find a Specialist",
          href: "/doctors",
          icon: Stethoscope,
          hint: "Browse verified consultants",
        },
        {
          label: "AI Health Assistant",
          href: "/ai-assistant",
          icon: Sparkles,
          hint: "Triage guidance and department suggestions",
        },
      ],
    },
  ];
}

/** Whether a sidebar link should render as the current page. */
export function isDashboardNavActive(
  pathname: string,
  href: string,
  role?: Role
): boolean {
  if (role) {
    const workspaceRoot = DASHBOARD_WORKSPACE[role].rootHref;
    if (href === workspaceRoot) return pathname === workspaceRoot;
  }
  if (pathname === href) return true;
  return href !== "/" && pathname.startsWith(`${href}/`);
}

/** Resolve the nav item + section for the current path (used in the top bar). */
export function findDashboardNavEntry(
  pathname: string,
  sections: DashboardNavSection[]
): { item: DashboardNavItem; section: string } | null {
  for (const section of sections) {
    for (const item of section.items) {
      if (isDashboardNavActive(pathname, item.href)) {
        return { item, section: section.title };
      }
    }
  }
  return null;
}
