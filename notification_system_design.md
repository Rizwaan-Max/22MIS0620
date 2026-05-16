# Campus Notification Platform — System Design

---

## Stage 1

### REST API Design & Contract

#### Overview

The notification platform exposes a RESTful HTTP API consumed by the frontend. All endpoints return JSON. Authentication is Bearer-token based (pre-authorised users are assumed per the brief).

---

#### Common Headers

**Request Headers**

```
Authorization: Bearer <token>
Content-Type: application/json
Accept: application/json
```

**Response Headers**

```
Content-Type: application/json
X-Request-Id: <uuid>
```

---

#### Endpoints

---

##### 1. List All Notifications

```
GET /api/notifications
```

**Query Parameters**

| Param               | Type    | Required | Default | Description                              |
|---------------------|---------|----------|---------|------------------------------------------|
| `page`              | integer | No       | 1       | Page number (1-based)                    |
| `limit`             | integer | No       | 20      | Results per page (max 100)               |
| `notification_type` | string  | No       | —       | Filter: `Event`, `Result`, `Placement`   |

**Response 200**

```json
{
  "success": true,
  "data": [
    {
      "ID": "d146095a-0d86-4a34-9e69-3900a14576bc",
      "Type": "Result",
      "Message": "mid-sem results published",
      "Timestamp": "2026-04-22 17:51:30"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "count": 15
  }
}
```

**Response 400**

```json
{
  "success": false,
  "error": "notification_type must be one of: Event, Result, Placement."
}
```

---

##### 2. Get Single Notification

```
GET /api/notifications/:id
```

**Path Parameters**

| Param | Type   | Description     |
|-------|--------|-----------------|
| `id`  | UUID   | Notification ID |

**Response 200**

```json
{
  "success": true,
  "data": {
    "ID": "d146095a-0d86-4a34-9e69-3900a14576bc",
    "Type": "Result",
    "Message": "mid-sem results published",
    "Timestamp": "2026-04-22 17:51:30"
  }
}
```

**Response 404**

```json
{
  "success": false,
  "error": "Notification with ID d146095a-... not found."
}
```

---

##### 3. Priority Inbox (Top-N)

```
GET /api/notifications/priority
```

**Query Parameters**

| Param               | Type    | Required | Default | Description                        |
|---------------------|---------|----------|---------|------------------------------------|
| `n`                 | integer | No       | 10      | Number of top notifications (1–50) |
| `notification_type` | string  | No       | —       | Filter by type                     |

**Response 200**

```json
{
  "success": true,
  "data": [
    {
      "ID": "b783218f-ea5a-4b7c-93a9-1f2f240d64b0",
      "Type": "Placement",
      "Message": "CSX Corporation hiring",
      "Timestamp": "2026-04-22 17:51:18",
      "priorityScore": 3001745581
    }
  ],
  "meta": {
    "topN": 10,
    "count": 10
  }
}
```

---

##### 4. Mark Notification as Read

```
PATCH /api/notifications/:id/read
```

**Response 200**

```json
{
  "success": true,
  "data": {
    "id": "d146095a-...",
    "is_read": true,
    "read_at": "2026-04-22T18:00:00Z"
  }
}
```

---

##### 5. Mark All Notifications as Read

```
POST /api/notifications/read-all
```

**Request Body**

```json
{
  "studentId": 1042
}
```

**Response 200**

```json
{
  "success": true,
  "message": "All notifications marked as read.",
  "updatedCount": 47
}
```

---

##### 6. Unread Count

```
GET /api/notifications/unread-count
```

**Response 200**

```json
{
  "success": true,
  "data": {
    "unreadCount": 12
  }
}
```

---

#### Real-Time Notification Mechanism

**Chosen approach: Server-Sent Events (SSE)**

```
GET /api/notifications/stream
```

**Headers (Server → Client)**

```
Content-Type: text/event-stream
Cache-Control: no-cache
Connection: keep-alive
```

**Event Format**

```
id: d146095a-0d86-4a34-9e69-3900a14576bc
event: notification
data: {"ID":"d146095a-...","Type":"Result","Message":"mid-sem published","Timestamp":"2026-04-22 17:51:30"}

```

**Why SSE over WebSockets?**

- Notifications are one-directional (server → client); SSE is purpose-built for this.
- SSE uses standard HTTP, so no extra firewall rules or proxy configuration.
- Native browser reconnect (`EventSource` API handles disconnects automatically).
- Less infrastructure overhead than WebSockets; suitable for a university-scale deployment.

**Client-side usage**

```typescript
const source = new EventSource("/api/notifications/stream", { withCredentials: true });
source.addEventListener("notification", (e) => {
  const n = JSON.parse(e.data);
  // update UI state
});
source.onerror = () => source.close();
```

---

## Stage 2

### Persistent Storage

#### Recommended Database: PostgreSQL

**Rationale**

| Criterion          | Decision                                                         |
|--------------------|------------------------------------------------------------------|
| Data structure     | Notifications are structured and relational (student ↔ notification) |
| Query patterns     | Range queries on `created_at`, equality on `student_id`, enum filter — all excel in RDBMS |
| ACID compliance    | Critical: a notification must either be saved or not; partial writes are unacceptable |
| Ecosystem          | Mature tooling, excellent Node.js drivers (`pg`), hosted on most cloud providers |
| JSON support       | PostgreSQL's JSONB column can store arbitrary metadata if needed without schema changes |

A NoSQL store (e.g. MongoDB) could work but adds complexity for join-like queries (e.g. "all students who got a Placement notification") without a clear performance win at this scale.

---

#### DB Schema

```sql
-- Enum for notification categories
CREATE TYPE notification_type AS ENUM ('Event', 'Result', 'Placement');

-- Students
CREATE TABLE students (
  id         SERIAL       PRIMARY KEY,
  name       VARCHAR(255) NOT NULL,
  email      VARCHAR(255) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Notifications
CREATE TABLE notifications (
  id                UUID              PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id        INTEGER           NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  notification_type notification_type NOT NULL,
  title             VARCHAR(512)      NOT NULL,
  message           TEXT              NOT NULL,
  is_read           BOOLEAN           NOT NULL DEFAULT FALSE,
  created_at        TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  read_at           TIMESTAMPTZ
);

-- Composite index for the most common query (unread per student, sorted by recency)
CREATE INDEX idx_notifications_student_unread_created
  ON notifications (student_id, is_read, created_at DESC);

-- Index for type-based filtering
CREATE INDEX idx_notifications_type_created
  ON notifications (notification_type, created_at DESC);
```

---

#### Problems at Scale and Solutions

| Problem                                   | Solution                                                                               |
|-------------------------------------------|----------------------------------------------------------------------------------------|
| Table grows to hundreds of millions of rows | **Table partitioning** by `created_at` (range partition by month). Old partitions can be archived or dropped. |
| Single-instance DB becomes a bottleneck   | **Read replicas** for SELECT queries; primary handles writes only.                     |
| Hot student (e.g. 50k reads on one row)   | **Row-level caching** in Redis with TTL; invalidate on write.                          |
| Mark-all-read is a bulk update            | **Background job** (pg_notify + worker queue) rather than synchronous UPDATE.          |
| SSE connections hold DB connections open  | Use Redis pub/sub as the SSE backend so DB connections are freed immediately.          |

---

#### Representative SQL Queries

**Fetch unread notifications for a student (paginated)**

```sql
SELECT id, notification_type, title, message, created_at
FROM   notifications
WHERE  student_id = $1
  AND  is_read    = FALSE
ORDER  BY created_at DESC
LIMIT  $2 OFFSET $3;
```

**Mark a single notification as read**

```sql
UPDATE notifications
SET    is_read = TRUE,
       read_at = NOW()
WHERE  id         = $1
  AND  student_id = $2;
```

**Mark all notifications as read for a student**

```sql
UPDATE notifications
SET    is_read = TRUE,
       read_at = NOW()
WHERE  student_id = $1
  AND  is_read    = FALSE;
```

**Unread count for a student**

```sql
SELECT COUNT(*) AS unread_count
FROM   notifications
WHERE  student_id = $1
  AND  is_read    = FALSE;
```

---

## Stage 3

### Query Analysis

#### Original Query

```sql
SELECT * FROM notifications
WHERE studentID = 1042 AND isRead = false
ORDER BY createdAt ASC;
```

**Is the query accurate?**

Mostly yes — it correctly fetches unread notifications for a specific student. However:

1. `ORDER BY createdAt ASC` shows oldest-first. For a notification inbox, **newest-first (`DESC`) is standard UX** unless the goal is to process notifications in arrival order.
2. `SELECT *` fetches all columns including potentially large `message` fields and future columns. Explicitly naming columns is more robust and performant.
3. No `LIMIT` clause — at 5,000,000 rows, a single student could theoretically have thousands of unread notifications; an unbounded result set can OOM the application server.

**Why is it slow?**

With 50,000 students and 5,000,000 notifications (~100 notifications per student on average), a full sequential scan on `notifications` examines every row unless a useful index exists. Even with an index on `studentID` alone, the database must:

1. Seek all rows for `studentID = 1042` (potentially thousands).
2. Filter by `isRead = false` from that subset.
3. Sort by `createdAt` — if the index doesn't include this column the engine materialises and sorts.

Without a composite index the query is O(n) where n = total rows in the table.

**What would you change?**

```sql
-- Corrected query
SELECT id, notification_type, title, message, created_at
FROM   notifications
WHERE  student_id = 1042
  AND  is_read    = FALSE
ORDER  BY created_at DESC   -- newest first
LIMIT  20;                  -- always paginate
```

**Add a composite index:**

```sql
CREATE INDEX idx_notifications_student_unread_created
  ON notifications (student_id, is_read, created_at DESC);
```

With this index, PostgreSQL performs an **index range scan** directly on `(student_id=1042, is_read=false)` and returns rows already in the correct sort order — **O(log n + k)** where k is the number of rows returned, rather than O(n).

**Likely computation cost (before vs after):**

| Scenario      | Cost                  |
|---------------|-----------------------|
| No index      | Sequential scan: ~5M row reads, ~2–10 seconds |
| With composite index | Index scan: ~50–200 row reads, <10ms |

---

**Should you index every column?**

**No.** This advice is harmful. Indexes:

- Consume **disk space** — indexing every column on a 5M-row table can multiply storage by 3–5×.
- **Slow down writes** — every `INSERT`, `UPDATE`, and `DELETE` must update all relevant indexes.
- The query planner may ignore indexes that don't improve selectivity (e.g. a boolean column like `is_read` in isolation is rarely selective enough to justify a standalone index).
- Composite indexes must match the query's access pattern (column order matters).

**Rule of thumb:** Index based on your actual query patterns, not defensively on every column.

---

**Query: All students who got a Placement notification in the last 7 days**

```sql
SELECT DISTINCT s.id, s.name, s.email
FROM   notifications n
JOIN   students      s ON s.id = n.student_id
WHERE  n.notification_type = 'Placement'
  AND  n.created_at >= NOW() - INTERVAL '7 days';
```

This query benefits from the `idx_notifications_type_created` index defined in Stage 2.

---

## Stage 4

### Caching Strategy to Reduce DB Load

The DB is overwhelmed because every page load triggers at least one `SELECT` against `notifications`. At 50,000 students, a peak registration/placement season can produce tens of thousands of concurrent requests per minute.

---

#### Strategy 1: Application-Layer Cache (Redis)

Cache the result of common queries (e.g. unread notifications per student) in Redis with a short TTL (e.g. 30 seconds to 2 minutes).

**Tradeoffs**

| Pro | Con |
|-----|-----|
| Sub-millisecond reads; removes DB pressure entirely for hot data | Stale data window (TTL duration) — a new notification may not appear instantly |
| Easy to implement with `ioredis` | Cache invalidation logic required on write operations |
| Can cache paginated results per (studentId, page) key | Redis adds operational complexity and cost |

**Invalidation rule:** On `INSERT notifications` for `student_id = X`, delete the cache key `notifications:X:*`.

---

#### Strategy 2: HTTP Response Caching (Cache-Control Headers)

Add `Cache-Control: private, max-age=30` to notification list responses. The browser reuses the last response for 30 seconds without hitting the backend.

**Tradeoffs**

| Pro | Con |
|-----|-----|
| Zero extra infrastructure | Only caches on the client; doesn't help if the same student opens multiple tabs or devices |
| Trivially implemented (one header) | No server-side benefit; DB is still hit by the first request per client per TTL window |

---

#### Strategy 3: Read Replica / DB Connection Pooling

Route all `SELECT` queries to a PostgreSQL read replica. Use `pgBouncer` for connection pooling to prevent connection exhaustion.

**Tradeoffs**

| Pro | Con |
|-----|-----|
| Exact data (no staleness) | Replication lag (typically <1s but can spike under write pressure) |
| No application-layer changes needed | Infrastructure cost of maintaining a replica |

---

#### Strategy 4: Pagination + Lazy Loading

Return only the first page (20 items) on page load instead of all notifications. Load more on scroll/click.

**Tradeoffs**

| Pro | Con |
|-----|-----|
| Dramatically reduces payload and DB row reads per request | More round-trips if user scrolls deep |
| Improves perceived performance | Requires frontend infinite-scroll or pagination UI |

---

#### Recommended Combination

1. **Redis cache** (TTL 60s) for `GET /api/notifications` responses per student.
2. **Pagination** (limit 20) to bound each DB query.
3. **Read replica** for all SELECT workloads once the single instance is saturated.
4. **SSE/WebSocket push** so clients don't poll at all — the server pushes new notifications, eliminating polling-induced DB load.

---

## Stage 5

### Reliable Bulk Notification (Notify All)

#### Shortcomings in the Original Pseudocode

```python
function notify_all(student_ids: array, message: string):
  for student_id in student_ids:
    send_email(student_id, message)   # calls Email API
    save_to_db(student_id, message)   # DB Insert
    push_to_app(student_id, message)  # real-time push
```

1. **Synchronous loop over 50,000 students** — this blocks a single thread/process for minutes. If it crashes at student #25,000, the remaining 25,000 never get notified and there is no retry mechanism.
2. **No atomicity / rollback** — `send_email` and `save_to_db` are independent operations; a partial failure (e.g. email sent but DB write failed) leaves the system in an inconsistent state with no way to reconcile.
3. **No error handling** — if `send_email` throws at student #200, the loop aborts and the remaining 49,800 students receive nothing.
4. **Email and DB in the same transaction boundary** — email delivery is non-transactional (you cannot roll back a sent email). Coupling them makes atomicity impossible and misleads future developers.
5. **No rate limiting** — most email providers (SendGrid, SES) throttle bulk sends; 50,000 sequential calls will hit rate limits immediately.

---

#### What to do about the 200 failed emails?

The logs show `send_email` failed for 200 students mid-way. Because the original implementation has no persistence of "sent" state, you cannot tell which 200 failed without reading logs manually.

**Immediate remediation:** Query the DB for students whose notification row exists but whose `email_sent_at` column is NULL (see revised schema below). Re-enqueue only those students' IDs for email retry.

---

#### Should DB save and email send happen together (in the same transaction)?

**No.** Reasons:

1. Email delivery is **not transactional** — once sent, it cannot be rolled back.
2. Holding a DB transaction open while waiting for an external HTTP call (SMTP / email API) blocks a DB connection and risks lock contention.
3. The correct pattern is **"save to DB first, then emit a side-effect"** — the DB row is the source of truth; the email is a derived side-effect.

---

#### Redesigned Approach

**Pattern: Transactional Outbox + Message Queue**

1. `POST /api/notifications/notify-all` saves all 50,000 notification rows to the DB **atomically** in a single bulk insert and appends a job to a message queue (Redis Streams, RabbitMQ, or SQS). The HTTP response returns immediately.
2. A **worker pool** (N workers, e.g. 10) consumes from the queue and processes each student independently:
   - Sends email via provider (with retry + exponential backoff).
   - Updates `email_sent_at` in the DB on success.
   - On permanent failure, marks the row `email_failed = true` for later audit.
3. `push_to_app` (SSE / WebSocket) is triggered by a DB trigger or a separate worker immediately after the DB insert — it is independent of email delivery.

---

#### Revised Pseudocode

```python
# DB schema addition
# ALTER TABLE notifications ADD COLUMN email_sent_at TIMESTAMPTZ;
# ALTER TABLE notifications ADD COLUMN email_failed   BOOLEAN NOT NULL DEFAULT FALSE;

function notify_all(student_ids: array, message: string) -> job_id:
  # Step 1: Bulk insert all notification rows atomically
  rows = build_notification_rows(student_ids, message)
  BEGIN TRANSACTION
    notification_ids = bulk_insert_notifications(rows)   # single INSERT ... VALUES (...)
    job_id = enqueue_email_job(notification_ids)         # transactional outbox row
  COMMIT  # if this fails, nothing was sent — safe to retry the whole request

  # Step 2: Trigger real-time push asynchronously (non-blocking)
  for notification_id in notification_ids:
    push_to_app_async(notification_id)   # fire-and-forget via SSE/WebSocket broker

  return job_id   # caller can poll /jobs/:id for progress


# Worker process (runs on N parallel workers)
function email_worker():
  while true:
    batch = dequeue_email_jobs(batch_size=100)   # pull 100 at a time
    for job in batch:
      try:
        send_email(job.student_id, job.message)
        update_notification(job.id, email_sent_at=NOW())
        ack(job)
      except RateLimitError:
        requeue_with_backoff(job, delay=60s)    # back off and retry
      except PermanentFailure:
        mark_email_failed(job.id)               # record for audit
        ack(job)                                # do not block queue
      except TransientError:
        requeue_with_backoff(job, delay=5s)     # retry up to 3 times


# Recovery: re-send failed emails
function retry_failed_emails(job_id: string):
  failed_rows = SELECT id, student_id, message
                FROM notifications
                WHERE job_id = :job_id AND email_failed = TRUE
  for row in failed_rows:
    enqueue_email_job([row.id])
```

---

#### Summary of Changes

| Concern            | Before                      | After                                           |
|--------------------|-----------------------------|-------------------------------------------------|
| Performance        | Sequential, single-threaded | Parallel worker pool (N workers)                |
| Fault tolerance    | Crash = all remaining lost  | Queue persists jobs; workers retry on failure   |
| Email + DB coupling| Coupled in same operation   | DB insert first; email is an async side-effect  |
| Observability      | No state tracking           | `email_sent_at`, `email_failed` columns in DB   |
| Partial recovery   | Manual log analysis         | Query `email_failed = TRUE` and re-enqueue      |

---

## Stage 6

### Priority Inbox Algorithm

#### Approach

Priority is determined by a two-factor composite score:

```
priorityScore = (typeWeight × 1,000,000) + unixTimestampSeconds
```

| Type      | Weight |
|-----------|--------|
| Placement | 3      |
| Result    | 2      |
| Event     | 1      |

Multiplying weight by 1,000,000 ensures type always dominates recency. Within the same type, a more recent notification always scores higher (unix timestamps in seconds are ~1.7 billion, well below the 3,000,000 gap between weight buckets).

#### Maintaining Top-10 Efficiently as New Notifications Arrive

**Algorithm: Min-Heap of size k (k = top-n)**

A min-heap keeps the k highest-scoring notifications. For each incoming notification:

1. Compute its `priorityScore`.
2. If the heap has fewer than k elements, push unconditionally.
3. Else if `score > heap.min()`, replace the minimum with the new notification.
4. Otherwise, discard.

**Complexity:** O(log k) per new notification — far better than O(n log n) re-sorting the full list each time. For k = 10 this is effectively O(1).

The implementation in `notificationService.ts` approximates this with a sorted array (sufficient for k ≤ 20 in this use case). For high-throughput streams, replace with a proper binary min-heap.

#### Code

See `notification_app_be/src/services/notificationService.ts` → `getTopNNotifications()`.

The standalone runnable script is available at `notification_app_be/src/scripts/priorityInbox.ts`.
