# Throne of Sands (عرش الرمال) — API Contracts & Distributed Backend Architecture

## 1. Authoritative Backend Topology

```text
[Unity URP / Web Client]
        │
        ├── HTTPS REST (JSON, Bearer JWT, Idempotency-Key header)
        ▼
[API Gateway / Load Balancer]
        │
        ├──► [City Service]      (Node.js/TS or FastAPI) ──► PostgreSQL (Optimistic version lock)
        ├──► [World & March Svc] (Authoritative tick)    ──► Redis Streams / Delayed ZSET + Redlock
        ├──► [Combat Worker]     (Deterministic seed)    ──► battle_reports (immutable + SHA-256)
        ├──► [Alliance & Chat]   (WebSocket/SSE gateway) ──► Redis Pub/Sub channels
        └──► [LiveOps & IAP Svc] (Idempotent webhooks)   ──► idempotency_keys ledger
```

---

## 2. Core REST Endpoints

### `POST /v1/cities/:cityId/buildings/upgrade` (`start_upgrade`)
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`
- **Request**:
  ```json
  { "slotIndex": 0, "expectedVersion": 14 }
  ```
- **Server Validation**:
  1. Verifies ownership & active queue limit (`activeUpgrades < vipMaxQueues`).
  2. Runs `UPDATE cities SET food=..., wood=..., version=version+1 WHERE id=$1 AND version=$2 AND food>=$3 ...`.
  3. Transitions building row `IDLE -> UPGRADING`, assigns authoritative `job_started_at = now()`, `job_ends_at = now() + duration`.
  4. Schedules completion job in Redis ZSET `jobs:city_timers`.
- **Response (`202 Accepted`)**:
  ```json
  {
    "buildingId": "uuid",
    "state": "UPGRADING",
    "targetLevel": 5,
    "startedAt": "2026-12-20T12:00:00Z",
    "endsAt": "2026-12-20T12:04:10Z",
    "cityVersion": 15
  }
  ```

### `POST /v1/marches/dispatch` (`dispatch_march`)
- **Headers**: `Idempotency-Key: <uuid>`
- **Request**:
  ```json
  {
    "cityId": "uuid",
    "purpose": "ATTACK",
    "targetTileId": "tile_412_219",
    "heroId": "tariq",
    "troops": { "infantry_t2": 120, "cavalry_t2": 80, "archer_t2": 60 },
    "rallyId": null
  }
  ```
- **Concurrency & Anti-Cheat**:
  - Acquires Redis lock `lock:city:{cityId}:army` (TTL 3s) + DB transaction `SELECT ... FROM armies WHERE city_id=$1 FOR UPDATE`.
  - Validates `sum(troops) <= marchCapacity(citadelLevel, techLevel)`.
  - Assigns cryptographically random `combatSeed` **server-side** (never trusted from client).
  - Schedules arrival timestamp in Redis ZSET `jobs:march_arrivals`.

### `POST /v1/marches/:marchId/recall` (`recall_march`)
- **Concurrency**:
  - Uses pessimistic lock `SELECT ... FROM marches WHERE id=$1 FOR UPDATE`.
  - Only allowed when `status === 'MARCHING'` and `ends_at - now() > 500ms`.
  - Computes elapsed progress `p = (now - startedAt) / (endsAt - startedAt)` and sets return duration to `p * originalDuration`.

### `POST /v1/rallies/:rallyId/join` (`join_rally`)
- **Request**:
  ```json
  {
    "cityId": "uuid",
    "troops": { "cavalry_t3": 50, "archer_t2": 40 }
  }
  ```
- **Validation**:
  - Verifies caller is in the same `alliance_id`.
  - Verifies `rallies.state === 'GATHERING'` and `now() < prep_ends_at`.
  - Enforces total aggregated troop cap inside serializable transaction.

### `POST /v1/alliances/help` (`alliance_help`)
- **Request**:
  ```json
  { "targetBuildingId": "uuid" }
  ```
- **Server Rules**:
  - Checks caller belongs to same alliance and hasn't already helped this `job_started_at`.
  - Reduces `job_ends_at` by `max(30s, remaining * 0.04)` (capped at `help_received_count <= embassyLevel + 10`).
  - Re-scores Redis ZSET timer key and publishes `CITY_JOB_UPDATED` over WebSocket.

### `POST /v1/cities/:cityId/teleport` (`teleport_city`)
- Atomically consumes `1` teleport item, verifies destination `(x, y)` is unblocked and outside rival sanctuary radius, updates `cities.coord_x/y` (computed `chunk_x/y` auto-updates), emits `MAP_TILE_DELTA` to both old and new chunk Pub/Sub rooms.

### `POST /v1/iap/webhook` (Idempotent Store Receipt Validation)
- Verifies signed Apple/Google/Stripe payload signature.
- Inserts `idempotency_key` inside the SAME database transaction that grants gold/VIP/bundle items. Duplicate webhook retries return the cached `200 OK` without double-granting.

---

## 3. Real-Time WebSocket / SSE Channels

| Channel | Direction | Payload |
|---|---|---|
| `ws://.../chunk:{kingdom}:{cx}:{cy}` | Server → Client | `MAP_TILE_DELTA`, `MARCH_SPAWNED`, `MARCH_UPDATED`, `RALLY_RING` |
| `ws://.../player:{playerId}` | Server → Client | `CITY_JOB_COMPLETED`, `BATTLE_REPORT_READY`, `INCOMING_RAID_ALERT` |
| `ws://.../alliance:{allianceId}` | Bidirectional | `CHAT_MSG`, `HELP_REQUEST`, `RALLY_STARTED` |

---

## 4. Anti-Cheat & Security Checklist
1. **Zero Client Trust**: Resources, timers, troop counts, speeds, damage, and RNG seeds are strictly computed server-side.
2. **Idempotent Mutations**: Every mutating endpoint requires an `Idempotency-Key` stored atomically with state updates.
3. **Optimistic + Pessimistic Locking**: Optimistic `version` guards city economy; pessimistic `FOR UPDATE` guards armies, rallies, and marches.
4. **Spatial Interest Management**: Clients only subscribe to visible chunk IDs (`chunk_x:chunk_y` ± 1 neighbor ring) to prevent map-wide data scraping and cut bandwidth by ~90%.
5. **Deterministic Replay Verification**: Every battle report stores `combat_seed` and SHA-256 `replay_hash` for support audits and desync detection.
