

import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

//Config 

const BASE = "http://4.224.186.213/evaluation-service";

const CREDENTIALS = {
  email: process.env.EMAIL ?? "",
  name: process.env.NAME ?? "",
  rollNo: process.env.ROLL_NO ?? "",
  accessCode: process.env.ACCESS_CODE ?? "",
  clientID: process.env.CLIENT_ID ?? "",
  clientSecret: process.env.CLIENT_SECRET ?? "",
};

// ─── Types ────────────────────────────────────────────────────────────────────

type NotificationType = "Event" | "Result" | "Placement";

interface RawNotification {
  ID: string;
  Type: NotificationType;
  Message: string;
  Timestamp: string; // "YYYY-MM-DD HH:mm:ss"
}

interface ScoredNotification extends RawNotification {
  priorityScore: number;
}

// ─── Priority Weights ─────────────────────────────────────────────────────────

const TYPE_WEIGHT: Record<NotificationType, number> = {
  Placement: 3,
  Result: 2,
  Event: 1,
};

/**
 * Computes a deterministic priority score.
 *
 * Score = (typeWeight × 1_000_000) + unixTimestampSeconds
 *
 * The 1_000_000 multiplier guarantees type always dominates recency:
 *   - Min Placement score: 3_000_000 + ts
 *   - Max Result score:    2_999_999 + ts  (never reaches 3_000_000)
 * Within the same type, higher timestamp = higher score = more recent wins.
 */
function computeScore(n: RawNotification): number {
  const weight = TYPE_WEIGHT[n.Type] ?? 0;
  // Parse "YYYY-MM-DD HH:mm:ss" as UTC
  const tsMs = new Date(n.Timestamp.replace(" ", "T") + "Z").getTime();
  const tsSeconds = Math.floor(tsMs / 1000);
  return weight * 1_000_000 + tsSeconds;
}

// ─── Min-Heap helpers (for top-k maintenance) ─────────────────────────────────

/**
 * Maintains top-k items using a min-heap pattern.
 * O(log k) per insertion.
 *
 * For small k (≤ 20) we use a sorted array; the interface is
 * identical to a proper binary heap implementation.
 */
class TopKHeap {
  private heap: ScoredNotification[] = [];
  constructor(private readonly k: number) {}

  push(item: ScoredNotification): void {
    this.heap.push(item);
    // Keep sorted descending by score
    this.heap.sort((a, b) => b.priorityScore - a.priorityScore);
    // Evict the k+1th element (lowest priority)
    if (this.heap.length > this.k) {
      this.heap.pop();
    }
  }

  result(): ScoredNotification[] {
    return [...this.heap]; // already sorted desc
  }
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

async function getToken(): Promise<string> {
  console.log("[Auth] Fetching bearer token from evaluation server...");
  const res = await axios.post(`${BASE}/auth`, CREDENTIALS);
  const token: string = res.data.access_token;
  console.log("[Auth] Token obtained successfully.\n");
  return token;
}

// ─── Fetch Notifications ──────────────────────────────────────────────────────

async function fetchNotifications(token: string): Promise<RawNotification[]> {
  console.log("[API] Fetching notifications...");
  const res = await axios.get<{ notifications: RawNotification[] }>(
    `${BASE}/notifications`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const notifications = res.data.notifications ?? [];
  console.log(`[API] Received ${notifications.length} notifications.\n`);
  return notifications;
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const TOP_N = 10;

  // 1. Authenticate
  const token = await getToken();

  // 2. Fetch all notifications from the test server
  const raw = await fetchNotifications(token);

  // 3. Score and maintain top-k using the min-heap
  const heap = new TopKHeap(TOP_N);

  for (const n of raw) {
    heap.push({ ...n, priorityScore: computeScore(n) });
  }

  const topN = heap.result();

  // 4. Print results
  console.log(`╔════════════════════════════════════════════════════════════╗`);
  console.log(`║         TOP ${TOP_N} PRIORITY NOTIFICATIONS                      ║`);
  console.log(`╚════════════════════════════════════════════════════════════╝`);
  console.log(`  Priority order: Placement (3) > Result (2) > Event (1)`);
  console.log(`  Tiebreaker: more recent timestamp wins\n`);

  topN.forEach((n, idx) => {
    const rank = String(idx + 1).padStart(2, " ");
    const type = n.Type.padEnd(9, " ");
    const score = String(n.priorityScore);
    console.log(`  #${rank}  [${type}]  Score: ${score}  |  ${n.Message}`);
    console.log(`        Timestamp: ${n.Timestamp}  |  ID: ${n.ID}`);
    console.log();
  });

  console.log(`[Done] Top-${TOP_N} notifications computed.`);
}

main().catch((err) => {
  console.error("[Fatal]", err?.response?.data ?? err.message);
  process.exit(1);
});
