/**
 * services/vehicleService.ts
 * In-memory vehicle and schedule management.
 * Replace the Map stores with a real DB adapter in production.
 */

import { v4 as uuidv4 } from "uuid";
import { Log } from "../../../logging_middleware/index";

// ─── Types ────────────────────────────────────────────────────────────────────

export type MaintenanceStatus = "scheduled" | "in_progress" | "completed" | "cancelled";
export type MaintenanceType = "oil_change" | "tyre_rotation" | "brake_inspection" | "full_service" | "other";

export interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  vin: string;
  ownerId: string;
  createdAt: string;
}

export interface MaintenanceSchedule {
  id: string;
  vehicleId: string;
  maintenanceType: MaintenanceType;
  scheduledDate: string; // ISO 8601
  status: MaintenanceStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── In-memory stores ─────────────────────────────────────────────────────────

const vehicles = new Map<string, Vehicle>();
const schedules = new Map<string, MaintenanceSchedule>();

// ─── Vehicle CRUD ─────────────────────────────────────────────────────────────

export async function createVehicle(data: Omit<Vehicle, "id" | "createdAt">): Promise<Vehicle> {
  const vehicle: Vehicle = {
    ...data,
    id: uuidv4(),
    createdAt: new Date().toISOString(),
  };
  vehicles.set(vehicle.id, vehicle);
  await Log("backend", "info", "service", `Vehicle created — id=${vehicle.id}, VIN=${vehicle.vin}`);
  return vehicle;
}

export async function getVehicle(id: string): Promise<Vehicle | null> {
  await Log("backend", "debug", "service", `Fetching vehicle id=${id}`);
  return vehicles.get(id) ?? null;
}

export async function listVehicles(): Promise<Vehicle[]> {
  await Log("backend", "debug", "service", `Listing all vehicles — count=${vehicles.size}`);
  return [...vehicles.values()];
}

export async function deleteVehicle(id: string): Promise<boolean> {
  const deleted = vehicles.delete(id);
  await Log("backend", deleted ? "info" : "warn", "service", `Vehicle delete — id=${id}, found=${deleted}`);
  return deleted;
}

// ─── Schedule CRUD ────────────────────────────────────────────────────────────

export async function createSchedule(
  data: Omit<MaintenanceSchedule, "id" | "createdAt" | "updatedAt" | "status">
): Promise<MaintenanceSchedule> {
  if (!vehicles.has(data.vehicleId)) {
    await Log("backend", "warn", "service", `createSchedule — vehicleId=${data.vehicleId} not found.`);
    throw Object.assign(new Error(`Vehicle ${data.vehicleId} not found.`), { statusCode: 404 });
  }
  const schedule: MaintenanceSchedule = {
    ...data,
    id: uuidv4(),
    status: "scheduled",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  schedules.set(schedule.id, schedule);
  await Log("backend", "info", "service", `Schedule created — id=${schedule.id}, vehicle=${data.vehicleId}, type=${data.maintenanceType}`);
  return schedule;
}

export async function getSchedule(id: string): Promise<MaintenanceSchedule | null> {
  return schedules.get(id) ?? null;
}

export async function listSchedulesByVehicle(vehicleId: string): Promise<MaintenanceSchedule[]> {
  await Log("backend", "debug", "service", `Listing schedules for vehicleId=${vehicleId}`);
  return [...schedules.values()].filter((s) => s.vehicleId === vehicleId);
}

export async function updateScheduleStatus(
  id: string,
  status: MaintenanceStatus
): Promise<MaintenanceSchedule | null> {
  const s = schedules.get(id);
  if (!s) {
    await Log("backend", "warn", "service", `updateScheduleStatus — schedule id=${id} not found.`);
    return null;
  }
  s.status = status;
  s.updatedAt = new Date().toISOString();
  schedules.set(id, s);
  await Log("backend", "info", "service", `Schedule ${id} status updated to ${status}.`);
  return s;
}

export async function deleteSchedule(id: string): Promise<boolean> {
  const deleted = schedules.delete(id);
  await Log("backend", deleted ? "info" : "warn", "service", `Schedule delete — id=${id}, found=${deleted}`);
  return deleted;
}
