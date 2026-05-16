// logger utility for frontend
// sends logs to the evaluation server

import axios from "axios";

type Level = "debug" | "info" | "warn" | "error" | "fatal";
type Pkg = "api" | "component" | "hook" | "page" | "state" | "style" | "auth" | "config" | "middleware" | "utils";

const LOG_URL = "http://4.224.186.213/evaluation-service/logs";

let authToken: string | null = null;

export function setFrontendToken(token: string) {
  authToken = token;
}

export async function Log(level: Level, pkg: Pkg, message: string): Promise<void> {
  if (!authToken) {
    // no token, just skip silently (or warn in dev)
    console.warn(`[logger] no token set, dropping log: [${level}][${pkg}] ${message}`);
    return;
  }

  try {
    await axios.post(
      LOG_URL,
      { stack: "frontend", level, package: pkg, message },
      {
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
      }
    );
  } catch {
    // swallow errors - logger shouldn't break the app
  }
}

export default Log;
