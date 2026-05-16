

import { Router } from "express";
import {
  listNotifications,
  listPriorityNotifications,
  getNotificationById,
} from "../controllers/notificationController";

const router = Router();

// GET /api/notifications 
router.get("/", listNotifications);

// GET /api/notifications/priority
router.get("/priority", listPriorityNotifications);

// GET /api/notifications/:id 
router.get("/:id", getNotificationById);

export default router;
