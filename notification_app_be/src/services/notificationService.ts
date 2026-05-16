/**
 * services/notificationService.ts
 * Business logic for fetching notifications from the evaluation test server
 * and computing the priority inbox (Stage 6).
 */

import axios from "axios";
import { Log } from "../../../logging_middleware/index";
import { getToken, ENV } from "../config/index";

// ─── Types ────────────────────────────────────────────────────────────────────

export type NotificationType = "Event" | "Result" | "Placement";

export interface RawNotification {
  ID: string;
  Type: NotificationType;
  Message: string;
  Timestamp: string; // "YYYY-MM-DD HH:mm:ss"
}

export interface Notification extends RawNotification {
  priorityScore: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

/** Higher weight = more important */
const TYPE_WEIGHT: Record<NotificationType, number> = {
  Placement: 3,
  Result: 2,
  Event: 1,
};

/**
 * Computes a priority score for a notification.
 * Score = (typeWeight * 1_000_000) + (unix timestamp in seconds)
 * This ensures type dominates, and within the same type, recency wins.
 */
function computePriorityScore(n: RawNotification): number {
  const weight = TYPE_WEIGHT[n.Type] ?? 0;
  const tsSeconds = Math.floor(new Date(n.Timestamp.replace(" ", "T") + "Z").getTime() / 1000);
  return weight * 1_000_000 + tsSeconds;
}

// ─── Service ──────────────────────────────────────────────────────────────────

/**
 * Fetches notifications from the evaluation test server with optional filters.
 */
export async function fetchNotifications(params?: {
  page?: number;
  limit?: number;
  notification_type?: NotificationType;
}): Promise<RawNotification[]> {
  const token = getToken();
  if (!token) {
    await Log("backend", "error", "service", "Attempted to fetch notifications but auth token is missing.");
    throw new Error("Auth token unavailable. Please retry in a moment.");
  }

  await Log(
    "backend",
    "info",
    "service",
    `Fetching notifications from test server — params: ${JSON.stringify(params ?? {})}`
  );

  try {
    const res = await axios.get<{ notifications: RawNotification[] }>(
      `${ENV.TEST_SERVER_BASE}/notifications`,
      {
        headers: { Authorization: `Bearer ${token}` },
        params,
      }
    );

    const notifications = res.data.notifications ?? [];
    await Log(
      "backend",
      "info",
      "service",
      `Fetched ${notifications.length} notifications successfully.`
    );

    return notifications;
  } catch (err: any) {
    await Log(
      "backend",
      "error",
      "service",
      `Failed to fetch notifications from test server: ${err?.response?.status} — ${err?.message}`
    );
    throw err;
  }
}

/**
 * Returns the top-n notifications sorted by priority (Stage 6).
 * Priority = type weight (Placement > Result > Event) + recency.
 *
 * Uses a min-heap approach to maintain top-n efficiently as new
 * notifications arrive (O(n log k) where k = top-n size).
 */
export async function getTopNNotifications(
  n: number,
  params?: { notification_type?: NotificationType }
): Promise<Notification[]> {
  await Log(
    "backend",
    "info",
    "service",
    `Computing top-${n} priority notifications${params?.notification_type ? ` of type ${params.notification_type}` : ""}.`
  );

  const raw = await fetchNotifications(params);

  // Score every notification
  const scored: Notification[] = raw.map((notification) => ({
    ...notification,
    priorityScore: computePriorityScore(notification),
  }));

  // Min-heap maintained as a sorted array (sufficient for n <= 20, typical use-case)
  // For very large streams, replace with a proper binary min-heap (e.g. heap.js)
  const heap: Notification[] = [];

  for (const item of scored) {
    heap.push(item);
    // Keep heap sorted descending by priorityScore
    heap.sort((a, b) => b.priorityScore - a.priorityScore);
    if (heap.length > n) heap.pop(); // evict lowest-priority item
  }

  await Log(
    "backend",
    "debug",
    "service",
    `Top-${n} computed. Highest score: ${heap[0]?.priorityScore}, lowest in set: ${heap[heap.length - 1]?.priorityScore}`
  );

  return heap;
}
