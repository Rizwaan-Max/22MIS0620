/**
 * controllers/vehicleController.ts
 */

import { Request, Response, NextFunction } from "express";
import { Log } from "../../../logging_middleware/index";
import * as svc from "../services/vehicleService";

// ─── Vehicles ─────────────────────────────────────────────────────────────────

export async function createVehicle(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { make, model, year, vin, ownerId } = req.body;
    if (!make || !model || !year || !vin || !ownerId) {
      await Log("backend", "warn", "handler", "createVehicle — missing required fields.");
      res.status(400).json({ success: false, error: "make, model, year, vin, ownerId are required." });
      return;
    }
    if (typeof year !== "number" || year < 1900 || year > 2100) {
      await Log("backend", "warn", "handler", `createVehicle — invalid year: ${year}`);
      res.status(400).json({ success: false, error: "year must be a valid 4-digit number." });
      return;
    }
    const vehicle = await svc.createVehicle({ make, model, year, vin, ownerId });
    res.status(201).json({ success: true, data: vehicle });
  } catch (err) { next(err); }
}

export async function getVehicle(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const v = await svc.getVehicle(req.params.id);
    if (!v) { res.status(404).json({ success: false, error: "Vehicle not found." }); return; }
    res.json({ success: true, data: v });
  } catch (err) { next(err); }
}

export async function listVehicles(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const vehicles = await svc.listVehicles();
    res.json({ success: true, data: vehicles, meta: { count: vehicles.length } });
  } catch (err) { next(err); }
}

export async function deleteVehicle(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const deleted = await svc.deleteVehicle(req.params.id);
    if (!deleted) { res.status(404).json({ success: false, error: "Vehicle not found." }); return; }
    res.json({ success: true, message: "Vehicle deleted." });
  } catch (err) { next(err); }
}

// ─── Schedules ────────────────────────────────────────────────────────────────

export async function createSchedule(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { vehicleId, maintenanceType, scheduledDate, notes } = req.body;
    if (!vehicleId || !maintenanceType || !scheduledDate) {
      await Log("backend", "warn", "handler", "createSchedule — missing required fields.");
      res.status(400).json({ success: false, error: "vehicleId, maintenanceType, scheduledDate are required." });
      return;
    }
    const schedule = await svc.createSchedule({ vehicleId, maintenanceType, scheduledDate, notes });
    res.status(201).json({ success: true, data: schedule });
  } catch (err) { next(err); }
}

export async function getSchedulesByVehicle(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const schedules = await svc.listSchedulesByVehicle(req.params.vehicleId);
    res.json({ success: true, data: schedules, meta: { count: schedules.length } });
  } catch (err) { next(err); }
}

export async function updateScheduleStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { status } = req.body;
    const validStatuses = ["scheduled", "in_progress", "completed", "cancelled"];
    if (!validStatuses.includes(status)) {
      await Log("backend", "warn", "handler", `updateScheduleStatus — invalid status: ${status}`);
      res.status(400).json({ success: false, error: `status must be one of: ${validStatuses.join(", ")}.` });
      return;
    }
    const updated = await svc.updateScheduleStatus(req.params.id, status);
    if (!updated) { res.status(404).json({ success: false, error: "Schedule not found." }); return; }
    res.json({ success: true, data: updated });
  } catch (err) { next(err); }
}

export async function deleteSchedule(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const deleted = await svc.deleteSchedule(req.params.id);
    if (!deleted) { res.status(404).json({ success: false, error: "Schedule not found." }); return; }
    res.json({ success: true, message: "Schedule deleted." });
  } catch (err) { next(err); }
}
