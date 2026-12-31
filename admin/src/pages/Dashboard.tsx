import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useMembers } from "../context/MembersContext";

export function Dashboard() {
  const navigate = useNavigate();
  const { members, reports, activities, loading } = useMembers();

  const stats = useMemo(() => {
    const totalMembers = members.length;
    const verifiedMembers = members.filter(
      (m) => m.verificationStatus === "Verified"
    ).length;
    const pendingVerifications = members.filter(
      (m) => m.verificationStatus === "Pending"
    ).length;
    const openReports = reports.filter((r) => r.status !== "Solved").length;
    return {
      totalMembers,
      verifiedMembers,
      pendingVerifications,
      openReports,
    };
  }, [members, reports]);

  if (loading && members.length === 0) {
    return <div>Loading dashboard...</div>;
  }

  return (
    <div>
      <div>
        <button type="button" onClick={() => navigate("/members")}>
          Members: {stats.totalMembers.toLocaleString("en-IN")}
        </button>
        <button type="button" onClick={() => navigate("/verification")}>
          Verified: {stats.verifiedMembers.toLocaleString("en-IN")}
        </button>
        <button type="button" onClick={() => navigate("/verification")}>
          Pending KYC: {stats.pendingVerifications.toLocaleString("en-IN")}
        </button>
        <button type="button" onClick={() => navigate("/reports")}>
          Open Reports: {stats.openReports.toLocaleString("en-IN")}
        </button>
      </div>

      <div>
        <h3>Recent Activity</h3>
        {activities.length === 0 ? (
          <p>No recent activity.</p>
        ) : (
          <ul>
            {activities.slice(0, 10).map((item) => (
              <li key={item.id}>
                {item.actorName} {item.actionText}
                {item.targetName ? ` ${item.targetName}` : ""} —{" "}
                {item.timestamp}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
