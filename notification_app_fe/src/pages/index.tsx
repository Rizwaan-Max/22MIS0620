import React, { useCallback, useEffect, useState } from "react";
import { useNotifications } from "../hooks/useNotifications";
import NotificationCard from "../components/NotificationCard";
import TypeFilter from "../components/TypeFilter";
import { getViewedIds } from "../state/viewedNotifications";
import Log from "../utils/logger";

export default function AllNotificationsPage() {
  const {
    notifications,
    viewedIds,
    loading,
    error,
    page,
    totalPages,
    totalCount,
    filterType,
    setPage,
    setFilterType,
    markAllRead,
    refresh,
  } = useNotifications();

  // local viewed state so unread count updates immediately on this page
  const [localViewed, setLocalViewed] = useState<Set<string>>(viewedIds);

  useEffect(() => {
    setLocalViewed(getViewedIds());
  }, [viewedIds]);

  useEffect(() => {
    Log("info", "page", "All Notifications page loaded");
  }, []);

  const handleCardView = useCallback((id: string) => {
    setLocalViewed((prev) => new Set([...prev, id]));
  }, []);

  const unreadCount = notifications.filter((n) => !localViewed.has(n.ID)).length;

  const handleFilterChange = (type: typeof filterType) => {
    setPage(1); // reset to first page when filter changes
    setFilterType(type);
  };

  return (
    <div className="page-wrapper">
      {/* Header row */}
      <div className="page-header">
        <div>
          <h1 className="page-title">All Notifications</h1>
          <p className="page-subtitle">Stay updated with placements, results, and events.</p>
        </div>

        <div className="header-actions">
          {unreadCount > 0 && (
            <span className="badge badge-blue">{unreadCount} new</span>
          )}

          <button
            className="icon-btn"
            onClick={markAllRead}
            title="Mark all as read"
          >
            ✓✓
          </button>

          <button
            className="icon-btn"
            onClick={refresh}
            title="Refresh"
          >
            ↻
          </button>
        </div>
      </div>

      {/* Filter */}
      <TypeFilter value={filterType} onChange={handleFilterChange} />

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

      {/* Cards */}
      {!loading && !error && notifications.map((notif) => (
        <NotificationCard
          key={notif.ID}
          notification={notif}
          isViewed={localViewed.has(notif.ID)}
          onView={handleCardView}
        />
      ))}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <div className="pagination">
          <button
            className="page-btn"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            ‹
          </button>

          {/* show page numbers, limit to 5 around current */}
          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter((p) => Math.abs(p - page) <= 2)
            .map((p) => (
              <button
                key={p}
                className={`page-btn ${p === page ? "current" : ""}`}
                onClick={() => setPage(p)}
              >
                {p}
              </button>
            ))}

          <button
            className="page-btn"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            ›
          </button>
        </div>
      )}
    </div>
  );
}
