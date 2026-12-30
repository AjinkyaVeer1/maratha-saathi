import type { ComponentType } from "react";
import { NavLink } from "react-router-dom";
import {
  Activity,
  Bell,
  CreditCard,
  Crown,
  FilePlus,
  Files,
  FileText,
  LayoutGrid,
  Ticket,
  UserCheck,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import logoSvg from "../assets/logo.svg";

type NavIcon = ComponentType<{ size?: number; strokeWidth?: number }>;

export interface NavBadges {
  verification?: number;
  reports?: number;
  notifications?: number;
}

export interface NavItem {
  label: string;
  path: string;
  icon: NavIcon;
  badgeKey?: keyof NavBadges;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutGrid },
  { label: "Members", path: "/members", icon: Users },
  {
    label: "Verification",
    path: "/verification",
    icon: UserCheck,
    badgeKey: "verification",
  },
  { label: "Live Activity", path: "/live-activity", icon: Activity },
  { label: "Subscriptions", path: "/subscriptions", icon: Crown },
  { label: "Payments", path: "/payments", icon: CreditCard },
  {
    label: "Reports",
    path: "/reports",
    icon: FileText,
    badgeKey: "reports",
  },
  { label: "Team", path: "/teams", icon: UsersRound },
  {
    label: "Notification",
    path: "/notifications",
    icon: Bell,
    badgeKey: "notifications",
  },
  { label: "Content", path: "/content", icon: Files },
  { label: "Blogs", path: "/blogs", icon: FilePlus },
  { label: "Coupons", path: "/coupons", icon: Ticket },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  badges?: NavBadges;
}

export function Sidebar({ open, onClose, badges }: SidebarProps) {
  return (
    <>
      {open ? (
        <div
          className="admin-sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      ) : null}

      <aside
        className={`admin-sidebar${open ? " admin-sidebar-open" : ""}`}
        aria-label="Admin navigation"
      >
        <div className="admin-sidebar-header">
          <img
            src={logoSvg}
            alt="Maratha Saathi"
            className="admin-sidebar-logo"
            draggable={false}
          />
          <button
            type="button"
            className="admin-sidebar-close"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="admin-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const badgeCount = item.badgeKey ? badges?.[item.badgeKey] : undefined;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  `admin-nav-item${isActive ? " admin-nav-item-active" : ""}`
                }
              >
                <span className="admin-nav-icon">
                  <Icon size={17} strokeWidth={1.85} />
                </span>
                <span className="admin-nav-label">{item.label}</span>
                {typeof badgeCount === "number" && badgeCount > 0 ? (
                  <span className="admin-nav-badge">{badgeCount}</span>
                ) : null}
              </NavLink>
            );
          })}
        </nav>
      </aside>
    </>
  );
}