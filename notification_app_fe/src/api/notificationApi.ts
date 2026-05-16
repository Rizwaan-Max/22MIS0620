// api calls for notifications
// TODO: move base url to env later

import axios from "axios";
import Log from "../utils/logger";

export type NotificationType = "Event" | "Result" | "Placement";

export interface RawNotification {
  ID: string;
  Type: NotificationType;
  Message: string;
  Timestamp: string;
}

export interface PriorityNotification extends RawNotification {
  priorityScore: number;
}

// proxied through next.js rewrites -> localhost:4000/api
const BASE_URL = "/api-proxy";

export interface FetchParams {
  page?: number;
  limit?: number;
  notification_type?: NotificationType;
}

export async function fetchNotifications(params?: FetchParams) {
  await Log("info", "api", `fetching notifications: ${JSON.stringify(params || {})}`);

  const res = await axios.get(`${BASE_URL}/notifications`, { params });
  await Log("debug", "api", `got ${res.data.data?.length ?? 0} notifications`);

  return res.data as {
    data: RawNotification[];
    meta: { page: number; limit: number; count: number };
  };
}

export async function fetchPriorityNotifications(n = 10, notification_type?: NotificationType) {
  await Log("info", "api", `fetching top ${n} priority notifications`);

  const res = await axios.get(`${BASE_URL}/notifications/priority`, {
    params: { n, notification_type },
  });

  await Log("debug", "api", `got ${res.data.data?.length ?? 0} priority notifications`);

  return res.data.data as PriorityNotification[];
}
