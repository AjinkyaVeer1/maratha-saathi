import { useCallback, useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, LogOut, Menu } from "lucide-react";
import {
  ADMIN_TOKEN_KEY,
  apiClient,
  configureUnauthorizedHandler,
} from "../api/client";
import { NAV_ITEMS, type NavBadges, Sidebar } from "./Sidebar";

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [badges, setBadges] = useState<NavBadges>({});
  const dropdownRef = useRef<HTMLDivElement>(null);

  const adminName = localStorage.getItem("ms_admin_name") || "Admin";
  const adminRole = localStorage.getItem("ms_admin_role") || "Admin";
  const adminEmail = localStorage.getItem("ms_admin_email") || "";

  const activeNav = NAV_ITEMS.find((item) =>
    location.pathname.startsWith(item.path)
  );
  const pageTitle = activeNav?.label ?? "Dashboard";

  const handleLogout = useCallback(() => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem("ms_admin_email");
    localStorage.removeItem("ms_admin_name");
    localStorage.removeItem("ms_admin_role");
    navigate("/login", { replace: true });
  }, [navigate]);

  useEffect(() => {
    configureUnauthorizedHandler(handleLogout);
    return () => configureUnauthorizedHandler(null);
  }, [handleLogout]);

  useEffect(() => {
    let active = true;
    apiClient
      .get<{
        stats?: {
          pendingVerification?: number;
          openReports?: number;
          notificationsCount?: number;
        };
      }>("/admin/dashboard")
      .then((res) => {
        if (!active || !res.data?.stats) return;
        setBadges({
          verification: res.data.stats.pendingVerification ?? 0,
          reports: res.data.stats.openReports ?? 0,
          notifications: res.data.stats.notificationsCount ?? 0,
        });
      })
      .catch(() => {
        // Ignore badge fetch errors so navigation still renders
      });

    return () => {
      active = false;
    };
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setSidebarOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div className="admin-shell">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        badges={badges}
      />

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>
            <h1 className="admin-page-title">{pageTitle}</h1>
          </div>

          <div className="admin-profile-wrap" ref={dropdownRef}>
            <button
              type="button"
              className="admin-profile-btn"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
            >
              <span className="admin-avatar" aria-hidden="true">
                {getInitials(adminName)}
              </span>
              <span className="admin-profile-text">
                <span className="admin-profile-role">{adminRole}</span>
                <span className="admin-profile-name">{adminName}</span>
              </span>
              <ChevronDown
                size={15}
                className={`admin-chevron${menuOpen ? " admin-chevron-open" : ""}`}
              />
            </button>

            {menuOpen ? (
              <div className="admin-dropdown" role="menu">
                <div className="admin-dropdown-meta">
                  <div className="admin-dropdown-email">{adminEmail}</div>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  className="admin-dropdown-item"
                  onClick={handleLogout}
                >
                  <LogOut size={15} />
                  <span>Logout</span>
                </button>
              </div>
            ) : null}
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}