

import { Router, Request, Response } from "express";
import { pool } from "../config/db";
import { Log } from "../../../logging_middleware/index";

const router = Router();

router.get("/health", async (_req: Request, res: Response) => {
  let dbStatus = "ok";
  try {
    await pool.query("SELECT 1");
  } catch {
    dbStatus = "unreachable";
    await Log("backend", "error", "route", "Health check: database is unreachable.");
  }

  const status = dbStatus === "ok" ? 200 : 503;
  res.status(status).json({
    status: dbStatus === "ok" ? "healthy" : "degraded",
    db: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

export default router;
