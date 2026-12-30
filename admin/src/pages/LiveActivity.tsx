import { useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useMembers } from "../context/MembersContext";
import "../styles/live-activity.css";

export function LiveActivity() {
  const navigate = useNavigate();
  const { members, activities, loading, error, refreshAll } = useMembers();

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const memberIds = useMemo(
    () => new Set(members.map((member) => member.id)),
    [members]
  );

  return (
    <div className="la-wrap">
      <div className="la-card">
        {error ? (
          <p className="la-empty" role="alert">
            {error}
          </p>
        ) : loading && activities.length === 0 ? (
          <p className="la-empty">Loading activity...</p>
        ) : activities.length > 0 ? (
          <div className="la-list">
            {activities.map((item) => {
              const actorClickable = memberIds.has(item.actorId);
              const targetClickable = Boolean(
                item.targetId && memberIds.has(item.targetId)
              );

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
                      {item.targetName ? (
                        <>
                          {" "}
                          <button
                            type="button"
                            className="la-actor-link"
                            disabled={!targetClickable}
                            onClick={() => {
                              if (item.targetId) {
                                navigate(`/members/${item.targetId}`);
                              }
                            }}
                          >
                            <strong>{item.targetName}</strong>
                            {item.targetId ? (
                              <>
                                {" "}
                                <span className="la-id">{item.targetId}</span>
                              </>
                            ) : null}
                          </button>
                        </>
                      ) : null}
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