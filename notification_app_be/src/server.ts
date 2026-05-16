/**
 * server.ts
 * Application entry point — bootstraps Express, initialises DB, refreshes auth token.
 */

import express from "express";
import cors from "cors";
import { refreshAuthToken, ENV } from "./config/index";
import { initDb } from "./config/db";
import { requestLogger } from "./middleware/requestLogger";
import { errorHandler } from "./middleware/errorHandler";
import notificationRoutes from "./routes/notificationRoutes";
import healthRoutes from "./routes/healthRoutes";
import { Log } from "../../logging_middleware/index";

const app = express();

// ─── Global Middleware ────────────────────────────────────────────────────────

app.use(cors({ origin: "http://localhost:3000", credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

// ─── Routes ───────────────────────────────────────────────────────────────────

app.use("/", healthRoutes);
app.use("/api/notifications", notificationRoutes);

// ─── 404 handler ─────────────────────────────────────────────────────────────

app.use(async (req, res) => {
  await Log("backend", "warn", "route", `404 — Route not found: ${req.method} ${req.originalUrl}`);
  res.status(404).json({ success: false, error: "Route not found." });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────

app.use(errorHandler);

// ─── Bootstrap ────────────────────────────────────────────────────────────────

async function bootstrap(): Promise<void> {
  // 1. Obtain auth token first so logging middleware is ready
  await refreshAuthToken();

  await Log("backend", "info", "config", "Starting campus notification API server.");

  // 2. Initialise DB schema (non-fatal if DB is not connected in dev)
  try {
    await initDb();
  } catch (err: any) {
    await Log(
      "backend",
      "warn",
      "db",
      `DB init skipped (non-fatal in dev): ${err.message}`
    );
  }

  // 3. Start listening
  app.listen(ENV.PORT, async () => {
    await Log(
      "backend",
      "info",
      "config",
      `Server is listening on port ${ENV.PORT} in ${ENV.NODE_ENV} mode.`
    );
    console.log(`[Server] Running at http://localhost:${ENV.PORT}`);
  });

  // 4. Refresh auth token every 45 minutes (tokens expire after ~1 hour)
  setInterval(async () => {
    await Log("backend", "info", "config", "Scheduled auth token refresh triggered.");
    await refreshAuthToken();
  }, 45 * 60 * 1000);
}

bootstrap().catch(async (err) => {
  await Log("backend", "fatal", "config", `Fatal bootstrap error: ${err.message}`);
  process.exit(1);
});

export default app;
