

import { Request, Response, NextFunction } from "express";
import { Log } from "../../../logging_middleware/index";

export async function requestLogger(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const start = Date.now();

  await Log(
    "backend",
    "info",
    "middleware",
    `Incoming ${req.method} ${req.originalUrl} — body keys: [${Object.keys(req.body ?? {}).join(", ") || "none"}]`
  );

  res.on("finish", async () => {
    const ms = Date.now() - start;
    const level = res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info";
    await Log(
      "backend",
      level,
      "middleware",
      `Completed ${req.method} ${req.originalUrl} → ${res.statusCode} in ${ms}ms`
    );
  });

  next();
}
