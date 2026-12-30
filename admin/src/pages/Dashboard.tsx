import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiClient, getApiErrorMessage } from "../api/client";
import { useMembers } from "../context/MembersContext";

interface DashboardStats {
  totalMembers: number;
  activeMembers: number;
  pendingVerification: number;
  openReports: number;
  notificationsCount: number;
  activeSubscriptions: number;
  revenue30dPaise: number;
}

function formatInrFromPaise(paise: number): string {
  const rupees = Math.round(paise / 100);
  if (rupees >= 10000000) {
    return `₹${(rupees / 10000000).toFixed(1).replace(/\.0$/, "")}Cr`;
  }
  if (rupees >= 100000) {
    return `₹${(rupees / 100000).toFixed(1).replace(/\.0$/, "")}L`;
  }
  return `₹${rupees.toLocaleString("en-IN")}`;
}

export function Dashboard() {
  const navigate = useNavigate();
  const { members, activities, refreshAll } = useMembers();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    apiClient
      .get<{ stats: DashboardStats }>("/admin/dashboard")
      .then((res) => {
        if (!active) return;
        setStats(res.data.stats);
      })
      .catch((err) => {
        if (!active) return;
        setError(getApiErrorMessage(err, "Failed to load dashboard stats."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const memberIds = useMemo(
    () => new Set(members.map((member) => member.id)),
    [members]
  );

  const recentActivities = useMemo(() => activities.slice(0, 8), [activities]);

  const kpiCards = [
    {
      label: "Total Members",
      value: stats ? stats.totalMembers.toLocaleString("en-IN") : "—",
      sub: stats
        ? `${stats.activeMembers.toLocaleString("en-IN")} active`
        : "Loading...",
      path: "/members",
    },
    {
      label: "Pending Verification",
      value: stats ? stats.pendingVerification.toLocaleString("en-IN") : "—",
      sub: "ID reviews queued",
      path: "/verification",
    },
    {
      label: "Active Subscriptions",
      value: stats ? stats.activeSubscriptions.toLocaleString("en-IN") : "—",
      sub: "Silver & Gold plans",
      path: "/subscriptions",
    },
    {
      label: "Revenue (30d)",
      value: stats ? formatInrFromPaise(stats.revenue30dPaise) : "—",
      sub: "Paid transactions",
      path: "/payments",
    },
    {
      label: "Open Reports",
      value: stats ? stats.openReports.toLocaleString("en-IN") : "—",
      sub: "In process or escalated",
      path: "/reports",
    },
    {
      label: "Notifications",
      value: stats ? stats.notificationsCount.toLocaleString("en-IN") : "—",
      sub: "Broadcasts & auto rules",
      path: "/notifications",
    },
  ];

  return (
    <div className="dash-wrap">
      <div className="dash-head">
        <p className="dash-subtitle">
          Live overview of members, KYC verifications, subscriptions, and
          moderation activity.
        </p>
        <button
          type="button"
          className="dash-refresh-btn"
          onClick={() => {
            void refreshAll();
            setLoading(true);
            apiClient
              .get<{ stats: DashboardStats }>("/admin/dashboard")
              .then((res) => {
                setStats(res.data.stats);
                setError(null);
              })
              .catch((err) => {
                setError(
                  getApiErrorMessage(err, "Failed to refresh dashboard.")
                );
              })
              .finally(() => setLoading(false));
          }}
        >
          Refresh
        </button>
      </div>

      {error ? (
        <p className="dash-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="dash-kpi-grid">
        {kpiCards.map((card) => (
          <button
            key={card.label}
            type="button"
            className="dash-kpi-card"
            onClick={() => navigate(card.path)}
          >
            <span className="dash-kpi-label">{card.label}</span>
            <span className="dash-kpi-value">
              {loading && !stats ? "..." : card.value}
            </span>
            <span className="dash-kpi-sub">{card.sub}</span>
          </button>
        ))}
      </div>

      <div className="dash-card">
        <div className="dash-card-head">
          <h2 className="dash-card-title">Recent Activity</h2>
          <button
            type="button"
            className="dash-link-btn"
            onClick={() => navigate("/live-activity")}
          >
            View all
          </button>
        </div>

        {recentActivities.length > 0 ? (
          <div className="la-list">
            {recentActivities.map((item) => {
              const actorClickable = memberIds.has(item.actorId);
              return (
                <div key={item.id} className="la-item">
                  <span className={`la-dot la-dot-${item.tone}`} />
                  <div className="la-content">
                    <p className="la-title">
                      <button
                        type="button"
                        className="la-actor-link"
                        disabled={!actorClickable}
                        onClick={() => navigate(`/members/${item.actorId}`)}
                      >
                        <strong>{item.actorName}</strong>{" "}
                        <span className="la-id">{item.actorId}</span>
                      </button>{" "}
                      <strong>{item.actionText}</strong>
                    </p>
                    <p className="la-time">{item.timestamp}</p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="la-empty">No recent activity recorded yet.</p>
        )}
      </div>
    </div>
  );
}