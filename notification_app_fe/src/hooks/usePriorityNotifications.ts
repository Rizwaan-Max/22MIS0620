// hook for the priority inbox page

import { useState, useEffect, useCallback } from "react";
import { fetchPriorityNotifications, NotificationType, PriorityNotification } from "../api/notificationApi";
import { getViewedIds, markAllAsViewed } from "../state/viewedNotifications";
import Log from "../utils/logger";

export function usePriorityNotifications() {
  const [notifications, setNotifications] = useState<PriorityNotification[]>([]);
  const [viewedIds, setViewedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [topN, setTopN] = useState(10);
  const [filterType, setFilterType] = useState<NotificationType | undefined>();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    await Log("info", "hook", `loading top ${topN} priority, filter: ${filterType || "all"}`);

    try {
      const data = await fetchPriorityNotifications(topN, filterType);
      setNotifications(data);
      setViewedIds(getViewedIds());

      await Log("debug", "hook", `loaded ${data.length} priority notifications`);
    } catch (err: any) {
      const msg = err?.response?.data?.error || err?.message || "Failed to load";
      setError(msg);
      await Log("error", "hook", `priority load failed: ${msg}`);
    } finally {
      setLoading(false);
    }
  }, [topN, filterType]);

  useEffect(() => {
    load();
  }, [load]);

  const markAllRead = useCallback(() => {
    markAllAsViewed(notifications.map((n) => n.ID));
    setViewedIds(getViewedIds());
  }, [notifications]);

  return {
    notifications,
    viewedIds,
    loading,
    error,
    topN,
    filterType,
    setTopN,
    setFilterType,
    markAllRead,
    refresh: load,
  };
}
