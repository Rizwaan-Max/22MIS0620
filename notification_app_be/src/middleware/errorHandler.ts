

import { Request, Response, NextFunction } from "express";
import { Log } from "../../../logging_middleware/index";

export interface AppError extends Error {
  statusCode?: number;
}

export async function errorHandler(
  err: AppError,
  req: Request,
  res: Response,
  _next: NextFunction
): Promise<void> {
  const statusCode = err.statusCode ?? 500;

  await Log(
    "backend",
    statusCode >= 500 ? "fatal" : "error",
    "handler",
    `Unhandled error on ${req.method} ${req.originalUrl}: [${statusCode}] ${err.message}`
  );

  res.status(statusCode).json({
    success: false,
    error: err.message ?? "Internal Server Error",
  });
}
