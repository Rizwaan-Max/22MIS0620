import React, { useEffect } from "react";
import { RawNotification } from "../api/notificationApi";
import { markAsViewed } from "../state/viewedNotifications";
import Log from "../utils/logger";

interface Props {
  notification: RawNotification & { priorityScore?: number };
  isViewed: boolean;
  onView?: (id: string) => void;
  // rank is optional, only used in priority inbox
  rank?: number;
}

// map type to badge class and label
const typeInfo: Record<string, { badgeClass: string; label: string }> = {
  Placement: { badgeClass: "badge badge-green", label: "🏆 Placement" },
  Result: { badgeClass: "badge badge-yellow", label: "📋 Result" },
  Event: { badgeClass: "badge badge-indigo", label: "🎉 Event" },
};

function formatDate(ts: string): string {
  // backend sends timestamps without Z sometimes
  const cleaned = ts.replace(" ", "T");
  const d = new Date(cleaned + (cleaned.includes("Z") ? "" : "Z"));
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const NotificationCard: React.FC<Props> = ({ notification, isViewed, onView, rank }) => {
  const info = typeInfo[notification.Type] || typeInfo.Event;

  // mark as viewed when card appears on screen
  useEffect(() => {
    if (!isViewed) {
      markAsViewed(notification.ID);
      onView?.(notification.ID);
      Log("debug", "component", `notification ${notification.ID} marked read`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const typeClass = notification.Type?.toLowerCase();

  return (
    <div className={`notif-card type-${typeClass} ${!isViewed ? "unread" : ""}`}>
      <div className="notif-card-top">
        <div className="notif-left">
          {!isViewed && <span className="unread-dot" />}
          <span className={info.badgeClass}>{info.label}</span>
        </div>
        <span className="notif-time">{formatDate(notification.Timestamp)}</span>
      </div>

      <p className={`notif-message ${!isViewed ? "unread" : ""}`}>
        {notification.Message}
      </p>

      <span className="notif-id">ID: {notification.ID}</span>

      {/* show rank if we're on the priority page */}
      {rank !== undefined && (
        <div>
          <span className={`priority-rank ${rank === 1 ? "rank-1" : ""}`}>
            #{rank}
          </span>
        </div>
      )}

      {notification.priorityScore !== undefined && (
        <span className="score-chip">score: {notification.priorityScore}</span>
      )}
    </div>
  );
};

export default NotificationCard;
