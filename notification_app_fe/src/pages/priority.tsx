import React, { useCallback, useEffect, useState } from "react";
import { usePriorityNotifications } from "../hooks/usePriorityNotifications";
import NotificationCard from "../components/NotificationCard";
import TypeFilter from "../components/TypeFilter";
import { getViewedIds } from "../state/viewedNotifications";
import Log from "../utils/logger";

export default function PriorityInboxPage() {
  const {
    notifications,
    viewedIds,
    loading,
    error,
    topN,
    filterType,
    setTopN,
    setFilterType,
    markAllRead,
    refresh,
  } = usePriorityNotifications();

  const [localViewed, setLocalViewed] = useState<Set<string>>(viewedIds);

  useEffect(() => {
    setLocalViewed(getViewedIds());
  }, [viewedIds]);

  useEffect(() => {
    Log("info", "page", "Priority Inbox page loaded");
  }, []);

  const handleCardView = useCallback((id: string) => {
    setLocalViewed((prev) => new Set([...prev, id]));
  }, []);

  const unreadCount = notifications.filter((n) => !localViewed.has(n.ID)).length;

  return (
    <div className="page-wrapper">
      {/* Header */}
      <div className="page-header">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span className="star-icon">⭐</span>
          <div>
            <h1 className="page-title">Priority Inbox</h1>
            <p className="page-subtitle">Top notifications ranked by importance and recency.</p>
          </div>
        </div>

        <div className="header-actions">
          {unreadCount > 0 && (
            <span className="badge badge-blue">{unreadCount} new</span>
          )}
          <button className="icon-btn" onClick={markAllRead} title="Mark all as read">
            ✓✓
          </button>
          <button className="icon-btn" onClick={refresh} title="Refresh">
            ↻
          </button>
        </div>
      </div>

      {/* Filter + top-N controls */}
      <div className="controls-box">
        <TypeFilter value={filterType} onChange={setFilterType} />

        <div style={{ marginTop: 14 }}>
          <p className="topn-label">
            Show top <strong>{topN}</strong> notifications
          </p>
          <div className="slider-row">
            <input
              type="range"
              min={5}
              max={20}
              step={5}
              value={topN}
              onChange={(e) => {
                const val = Number(e.target.value);
                Log("debug", "component", `top-N changed to ${val}`);
                setTopN(val);
              }}
            />
            <span className="slider-val">{topN}</span>
          </div>
          {/* slider ticks as hint */}
          <div style={{ display: "flex", gap: 48, marginLeft: 2, marginTop: 2 }}>
            {[5, 10, 15, 20].map((v) => (
              <span key={v} style={{ fontSize: 10, color: "#a0aec0" }}>{v}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Priority type legend */}
      <div className="priority-legend">
        <span className="legend-label">Priority order:</span>
        <span className="badge badge-green">🏆 Placement</span>
        <span className="badge badge-yellow">📋 Result</span>
        <span className="badge badge-indigo">🎉 Event</span>
      </div>

      <hr className="divider" />

      {/* Loading */}
      {loading && (
        <div className="loading-wrapper">
          <div className="spinner" />
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="error-box">
          <span>{error}</span>
          <button className="retry-btn" onClick={refresh}>Retry</button>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && notifications.length === 0 && (
        <div className="empty-state">
          <p>No notifications found.</p>
        </div>
      )}

      {/* Notification cards with rank number */}
      {!loading && !error && notifications.map((notif, index) => (
        <NotificationCard
          key={notif.ID}
          notification={notif}
          isViewed={localViewed.has(notif.ID)}
          onView={handleCardView}
          rank={index + 1}
        />
      ))}
    </div>
  );
}
