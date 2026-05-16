

import { Request, Response, NextFunction } from "express";
import { Log } from "../../../logging_middleware/index";
import {
  fetchNotifications,
  getTopNNotifications,
  NotificationType,
} from "../services/notificationService";

const VALID_TYPES = new Set<string>(["Event", "Result", "Placement"]);


export async function listNotifications(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const page = parseInt((req.query.page as string) ?? "1", 10);
    const limit = parseInt((req.query.limit as string) ?? "20", 10);
    const notification_type = req.query.notification_type as string | undefined;

    if (isNaN(page) || page < 1) {
      await Log("backend", "warn", "handler", `Invalid page param received: ${req.query.page}`);
      res.status(400).json({ success: false, error: "page must be a positive integer." });
      return;
    }
    if (isNaN(limit) || limit < 1 || limit > 100) {
      await Log("backend", "warn", "handler", `Invalid limit param received: ${req.query.limit}`);
      res.status(400).json({ success: false, error: "limit must be between 1 and 100." });
      return;
    }
    if (notification_type && !VALID_TYPES.has(notification_type)) {
      await Log(
        "backend",
        "warn",
        "handler",
        `Unknown notification_type filter received: ${notification_type}`
      );
      res.status(400).json({
        success: false,
        error: `notification_type must be one of: ${[...VALID_TYPES].join(", ")}.`,
      });
      return;
    }

    await Log(
      "backend",
      "debug",
      "controller",
      `listNotifications called — page=${page}, limit=${limit}, type=${notification_type ?? "all"}`
    );

    const notifications = await fetchNotifications({
      page,
      limit,
      notification_type: notification_type as NotificationType | undefined,
    });

    res.status(200).json({
      success: true,
      data: notifications,
      meta: { page, limit, count: notifications.length },
    });
  } catch (err) {
    next(err);
  }
}


export async function listPriorityNotifications(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawN = req.query.n as string | undefined;
    const n = rawN ? parseInt(rawN, 10) : 10;
    const notification_type = req.query.notification_type as string | undefined;

    if (isNaN(n) || n < 1 || n > 50) {
      await Log("backend", "warn", "handler", `Invalid n param for priority endpoint: ${rawN}`);
      res.status(400).json({ success: false, error: "n must be between 1 and 50." });
      return;
    }
    if (notification_type && !VALID_TYPES.has(notification_type)) {
      await Log(
        "backend",
        "warn",
        "handler",
        `Unknown notification_type for priority endpoint: ${notification_type}`
      );
      res.status(400).json({
        success: false,
        error: `notification_type must be one of: ${[...VALID_TYPES].join(", ")}.`,
      });
      return;
    }

    await Log(
      "backend",
      "debug",
      "controller",
      `listPriorityNotifications called — top-${n}, type=${notification_type ?? "all"}`
    );

    const topN = await getTopNNotifications(n, {
      notification_type: notification_type as NotificationType | undefined,
    });

    res.status(200).json({
      success: true,
      data: topN,
      meta: { topN: n, count: topN.length },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/notifications/:id 

export async function getNotificationById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;
    if (!id) {
      await Log("backend", "warn", "handler", "getNotificationById called without an ID.");
      res.status(400).json({ success: false, error: "Notification ID is required." });
      return;
    }

    await Log("backend", "debug", "controller", `getNotificationById — id=${id}`);

    const all = await fetchNotifications();
    const found = all.find((n) => n.ID === id);

    if (!found) {
      await Log("backend", "warn", "handler", `Notification not found for id=${id}`);
      res.status(404).json({ success: false, error: `Notification with ID ${id} not found.` });
      return;
    }

    res.status(200).json({ success: true, data: found });
  } catch (err) {
    next(err);
  }
}
