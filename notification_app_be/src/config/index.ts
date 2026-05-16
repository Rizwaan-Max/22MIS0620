

import dotenv from "dotenv";
import axios from "axios";
import { Log, setAuthToken } from "../../../logging_middleware/index";

dotenv.config();



export const ENV = {
  CLIENT_ID: process.env.CLIENT_ID ?? "",
  CLIENT_SECRET: process.env.CLIENT_SECRET ?? "",
  EMAIL: process.env.EMAIL ?? "",
  ROLL_NO: process.env.ROLL_NO ?? "",
  ACCESS_CODE: process.env.ACCESS_CODE ?? "",
  NAME: process.env.NAME ?? "",
  PORT: parseInt(process.env.PORT ?? "4000", 10),
  NODE_ENV: process.env.NODE_ENV ?? "development",
  DB_HOST: process.env.DB_HOST ?? "localhost",
  DB_PORT: parseInt(process.env.DB_PORT ?? "5432", 10),
  DB_NAME: process.env.DB_NAME ?? "campus_notifications",
  DB_USER: process.env.DB_USER ?? "postgres",
  DB_PASSWORD: process.env.DB_PASSWORD ?? "postgres",
  TEST_SERVER_BASE: "http://4.224.186.213/evaluation-service",
};



let _token: string | null = null;
let _tokenExpiresAt: number = 0;

export function getToken(): string | null {
  return _token;
}


export async function refreshAuthToken(): Promise<void> {
  try {
    const res = await axios.post(`${ENV.TEST_SERVER_BASE}/auth`, {
      email: ENV.EMAIL,
      name: ENV.NAME,
      rollNo: ENV.ROLL_NO,
      accessCode: ENV.ACCESS_CODE,
      clientID: ENV.CLIENT_ID,
      clientSecret: ENV.CLIENT_SECRET,
    });

    _token = res.data.access_token;
    _tokenExpiresAt = res.data.expires_in;
    setAuthToken(_token!);

    await Log("backend", "info", "config", "Auth token refreshed successfully from evaluation server.");
  } catch (err: any) {
    console.error("[Config] Failed to refresh auth token:", err?.message);

  }
}


export function isTokenValid(): boolean {
  return !!_token && Date.now() / 1000 < _tokenExpiresAt - 60;
}
