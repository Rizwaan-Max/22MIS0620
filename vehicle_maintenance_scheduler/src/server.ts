/**
 * server.ts — Vehicle Maintenance Scheduler
 */

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import {
  createVehicle, getVehicle, listVehicles, deleteVehicle,
  createSchedule, getSchedulesByVehicle, updateScheduleStatus, deleteSchedule,
} from "./controllers/vehicleController";
import { Log, setAuthToken } from "../../logging_middleware/index";
import axios from "axios";

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT ?? "5000", 10);
const BASE = "http://4.224.186.213/evaluation-service";

app.use(cors());
app.use(express.json());

// Logging middleware
app.use(async (req, _res, next) => {
  await Log("backend", "info", "middleware", `${req.method} ${req.originalUrl}`);
  next();
});

// Routes
app.get("/api/vehicles", listVehicles);
app.post("/api/vehicles", createVehicle);
app.get("/api/vehicles/:id", getVehicle);
app.delete("/api/vehicles/:id", deleteVehicle);

app.get("/api/vehicles/:vehicleId/schedules", getSchedulesByVehicle);
app.post("/api/schedules", createSchedule);
app.patch("/api/schedules/:id/status", updateScheduleStatus);
app.delete("/api/schedules/:id", deleteSchedule);

app.get("/health", (_req, res) => res.json({ status: "healthy" }));

app.use(async (req, res) => {
  await Log("backend", "warn", "route", `404 — ${req.method} ${req.originalUrl}`);
  res.status(404).json({ success: false, error: "Not found." });
});

async function bootstrap() {
  try {
    const res = await axios.post(`${BASE}/auth`, {
      email: process.env.EMAIL,
      name: process.env.NAME,
      rollNo: process.env.ROLL_NO,
      accessCode: process.env.ACCESS_CODE,
      clientID: process.env.CLIENT_ID,
      clientSecret: process.env.CLIENT_SECRET,
    });
    setAuthToken(res.data.access_token);
    await Log("backend", "info", "config", "Auth token set for vehicle maintenance scheduler.");
  } catch {
    console.warn("[Bootstrap] Could not fetch auth token.");
  }

  app.listen(PORT, async () => {
    await Log("backend", "info", "config", `Vehicle Maintenance Scheduler running on port ${PORT}.`);
    console.log(`[Server] http://localhost:${PORT}`);
  });
}

bootstrap();
