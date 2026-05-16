

import axios from "axios";

// ─── Types ────────────────────────────────────────────────────────────────────

type Stack = "backend" | "frontend";

type Level = "debug" | "info" | "warn" | "error" | "fatal";

type BackendPackage =
  | "cache"
  | "controller"
  | "cron_job"
  | "db"
  | "domain"
  | "handler"
  | "repository"
  | "route"
  | "service";

type FrontendPackage = "api" | "component" | "hook" | "page" | "state" | "style";

type SharedPackage = "auth" | "config" | "middleware" | "utils";

type Package = BackendPackage | FrontendPackage | SharedPackage;

export interface LogPayload {
  stack: Stack;
  level: Level;
  package: Package;
  message: string;
}

export interface LogResponse {
  logID: string;
  message: string;
}



const LOG_API_URL = "http://4.224.186.213/evaluation-service/logs";



let _authToken: string | null = null;

export function setAuthToken(token: string): void {
  _authToken = token;
}


export async function Log(
  stack: Stack,
  level: Level,
  pkg: Package,
  message: string
): Promise<LogResponse | null> {
  if (!_authToken) {

    console.warn(
      `[LogMiddleware] Auth token not set. Dropping log: [${stack}][${level}][${pkg}] ${message}`
    );
    return null;
  }

  const payload: LogPayload = {
    stack,
    level,
    package: pkg,
    message,
  };

  try {
    const response = await axios.post<LogResponse>(LOG_API_URL, payload, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${_authToken}`,
      },
    });
    return response.data;
  } catch (err: any) {

    console.error(
      `[LogMiddleware] Failed to send log to test server: ${err?.message ?? err}`
    );
    return null;
  }
}

export default Log;
