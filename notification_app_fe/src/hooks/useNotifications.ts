// hook for the main notifications page
// handles loading, pagination and filter

import { useState, useEffect, useCallback } from "react";
import { fetchNotifications, NotificationType, RawNotification } from "../api/notificationApi";
import { getViewedIds, markAllAsViewed } from "../state/viewedNotifications";
import Log from "../utils/logger";

const PAGE_SIZE = 20;

export function useNotifications() {
  const [notifications, setNotifications] = useState<RawNotification[]>([]);
  const [viewedIds, setViewedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [filterType, setFilterType] = useState<NotificationType | undefined>();

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);

    await Log("info", "hook", `loading page ${page}, filter: ${filterType || "all"}`);

    try {
      const result = await fetchNotifications({
        page,
        limit: PAGE_SIZE,
        notification_type: filterType,
      });

      setNotifications(result.data);
      setTotalCount(result.meta.count);
      setViewedIds(getViewedIds());

      await Log("debug", "hook", `loaded ${result.data.length} notifications`);
    } catch (err: any) {
      const msg = err?.response?.data?.error || err?.message || "Something went wrong";
      setError(msg);
      await Log("error", "hook", `failed to load notifications: ${msg}`);
    } finally {
      setLoading(false);
    }
  }, [page, filterType]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markAllRead = useCallback(() => {
    markAllAsViewed(notifications.map((n) => n.ID));
    setViewedIds(getViewedIds());
  }, [notifications]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return {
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
    refresh: loadNotifications,
  };
}
