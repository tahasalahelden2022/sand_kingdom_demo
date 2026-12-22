-- =============================================================================
-- Throne of Sands (عرش الرمال) — Production PostgreSQL 16 Database Schema
-- Authoritative 4X Middle-Eastern Strategy MMO Data Model
-- Features: Optimistic locking (version), spatial chunk indexing (chunk_x/y),
--           CHECK constraints, idempotent IAP/reward ledger, deterministic seed
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. PLAYERS
-- -----------------------------------------------------------------------------
CREATE TABLE players (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_auth_id    TEXT UNIQUE NOT NULL,
    display_name        VARCHAR(40) NOT NULL,
    kingdom_id          INTEGER NOT NULL DEFAULT 1,
    locale              VARCHAR(10) NOT NULL DEFAULT 'ar',
    vip_points          BIGINT NOT NULL DEFAULT 0 CHECK (vip_points >= 0),
    power_total         BIGINT NOT NULL DEFAULT 0 CHECK (power_total >= 0),
    shield_ends_at      TIMESTAMPTZ,
    login_streak        INTEGER NOT NULL DEFAULT 1 CHECK (login_streak >= 1),
    last_login_claim_on DATE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_players_kingdom_power ON players (kingdom_id, power_total DESC);

-- -----------------------------------------------------------------------------
-- 2. ALLIANCES & TERRITORIES
-- -----------------------------------------------------------------------------
CREATE TABLE alliances (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kingdom_id          INTEGER NOT NULL,
    tag                 VARCHAR(5) NOT NULL,
    name                VARCHAR(48) NOT NULL,
    leader_player_id    UUID NOT NULL REFERENCES players(id),
    power_total         BIGINT NOT NULL DEFAULT 0,
    gift_level          INTEGER NOT NULL DEFAULT 1 CHECK (gift_level BETWEEN 1 AND 30),
    max_members         INTEGER NOT NULL DEFAULT 50,
    emblem_code         VARCHAR(32) NOT NULL DEFAULT 'lapis_crescent',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (kingdom_id, tag)
);

CREATE TABLE alliance_members (
    alliance_id         UUID NOT NULL REFERENCES alliances(id) ON DELETE CASCADE,
    player_id           UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    rank                SMALLINT NOT NULL CHECK (rank BETWEEN 1 AND 5), -- 5 = Leader
    contribution_pts    BIGINT NOT NULL DEFAULT 0,
    joined_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (alliance_id, player_id),
    UNIQUE (player_id)
);

CREATE TABLE alliance_territories (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    alliance_id         UUID NOT NULL REFERENCES alliances(id) ON DELETE CASCADE,
    kingdom_id          INTEGER NOT NULL,
    center_x            INTEGER NOT NULL CHECK (center_x BETWEEN 0 AND 1000),
    center_y            INTEGER NOT NULL CHECK (center_y BETWEEN 0 AND 1000),
    radius              INTEGER NOT NULL CHECK (radius BETWEEN 20 AND 300),
    chunk_x             INTEGER GENERATED ALWAYS AS (center_x / 250) STORED,
    chunk_y             INTEGER GENERATED ALWAYS AS (center_y / 250) STORED,
    defense_bonus_bps   INTEGER NOT NULL DEFAULT 1000, -- 1000 bps = +10%
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_alliance_territories_chunk ON alliance_territories (kingdom_id, chunk_x, chunk_y);

-- -----------------------------------------------------------------------------
-- 3. CITIES (with spatial chunk index & optimistic locking)
-- -----------------------------------------------------------------------------
CREATE TABLE cities (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    player_id           UUID NOT NULL UNIQUE REFERENCES players(id) ON DELETE CASCADE,
    kingdom_id          INTEGER NOT NULL DEFAULT 1,
    name                VARCHAR(48) NOT NULL,
    coord_x             INTEGER NOT NULL CHECK (coord_x BETWEEN 0 AND 1000),
    coord_y             INTEGER NOT NULL CHECK (coord_y BETWEEN 0 AND 1000),
    chunk_x             INTEGER GENERATED ALWAYS AS (coord_x / 250) STORED,
    chunk_y             INTEGER GENERATED ALWAYS AS (coord_y / 250) STORED,
    food                BIGINT NOT NULL DEFAULT 0 CHECK (food >= 0),
    wood                BIGINT NOT NULL DEFAULT 0 CHECK (wood >= 0),
    iron                BIGINT NOT NULL DEFAULT 0 CHECK (iron >= 0),
    gold                BIGINT NOT NULL DEFAULT 0 CHECK (gold >= 0),
    wall_hp             INTEGER NOT NULL DEFAULT 1000 CHECK (wall_hp >= 0),
    max_wall_hp         INTEGER NOT NULL DEFAULT 1000 CHECK (max_wall_hp > 0),
    version             INTEGER NOT NULL DEFAULT 1, -- Optimistic concurrency lock
    last_resource_tick  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (kingdom_id, coord_x, coord_y)
);

CREATE INDEX idx_cities_spatial_chunk ON cities (kingdom_id, chunk_x, chunk_y);

-- -----------------------------------------------------------------------------
-- 4. BUILDINGS (Finite State Machine backed by server timestamps)
-- -----------------------------------------------------------------------------
CREATE TABLE buildings (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    city_id             UUID NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
    slot_index          SMALLINT NOT NULL CHECK (slot_index BETWEEN 0 AND 31),
    building_type       VARCHAR(24) NOT NULL CHECK (
                            building_type IN (
                                'citadel', 'barracks', 'stables', 'archery', 'siege',
                                'academy', 'embassy', 'hospital', 'warehouse',
                                'farm', 'sawmill', 'iron_mine', 'gold_mine',
                                'wall', 'watchtower'
                            )
                        ),
    level               SMALLINT NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 30),
    state               VARCHAR(16) NOT NULL DEFAULT 'IDLE' CHECK (
                            state IN ('IDLE', 'CONSTRUCTING', 'UPGRADING', 'TRAINING', 'RESEARCHING')
                        ),
    job_started_at      TIMESTAMPTZ,
    job_ends_at         TIMESTAMPTZ,
    help_received_count SMALLINT NOT NULL DEFAULT 0,
    version             INTEGER NOT NULL DEFAULT 1,
    UNIQUE (city_id, slot_index)
);

CREATE INDEX idx_buildings_active_jobs ON buildings (job_ends_at) WHERE state <> 'IDLE';

-- -----------------------------------------------------------------------------
-- 5. ARMIES & WOUNDED (per city, per troop tier/category)
-- -----------------------------------------------------------------------------
CREATE TABLE armies (
    city_id             UUID NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
    troop_id            VARCHAR(24) NOT NULL, -- e.g. infantry_t1..t4, cavalry_t1..t4
    home_count          INTEGER NOT NULL DEFAULT 0 CHECK (home_count >= 0),
    wounded_count       INTEGER NOT NULL DEFAULT 0 CHECK (wounded_count >= 0),
    marching_count      INTEGER NOT NULL DEFAULT 0 CHECK (marching_count >= 0),
    PRIMARY KEY (city_id, troop_id)
);

-- -----------------------------------------------------------------------------
-- 6. RALLIES & MARCHES (Server-authoritative arrival + combat seed)
-- -----------------------------------------------------------------------------
CREATE TABLE rallies (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    alliance_id         UUID NOT NULL REFERENCES alliances(id) ON DELETE CASCADE,
    leader_city_id      UUID NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
    target_tile_id      TEXT NOT NULL,
    target_x            INTEGER NOT NULL,
    target_y            INTEGER NOT NULL,
    capacity            INTEGER NOT NULL CHECK (capacity > 0),
    state               VARCHAR(16) NOT NULL DEFAULT 'GATHERING' CHECK (
                            state IN ('GATHERING', 'MARCHING', 'RESOLVED', 'CANCELLED')
                        ),
    prep_ends_at        TIMESTAMPTZ NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE marches (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_city_id       UUID NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
    rally_id            UUID REFERENCES rallies(id) ON DELETE SET NULL,
    purpose             VARCHAR(16) NOT NULL CHECK (purpose IN ('ATTACK', 'GATHER', 'SCOUT', 'REINFORCE')),
    status              VARCHAR(16) NOT NULL CHECK (status IN ('MARCHING', 'GATHERING', 'RETURNING', 'COMPLETED', 'RECALLED')),
    start_x             INTEGER NOT NULL,
    start_y             INTEGER NOT NULL,
    target_tile_id      TEXT NOT NULL,
    target_x            INTEGER NOT NULL,
    target_y            INTEGER NOT NULL,
    hero_id             VARCHAR(24),
    troops_json         JSONB NOT NULL, -- {"infantry_t2": 120, ...}
    loot_json           JSONB NOT NULL DEFAULT '{"food":0,"wood":0,"iron":0,"gold":0}',
    combat_seed         BIGINT NOT NULL, -- Deterministic PRNG seed assigned by server
    started_at          TIMESTAMPTZ NOT NULL,
    ends_at             TIMESTAMPTZ NOT NULL,
    version             INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX idx_marches_due ON marches (ends_at) WHERE status IN ('MARCHING', 'GATHERING', 'RETURNING');
CREATE INDEX idx_marches_target ON marches (target_tile_id) WHERE status = 'MARCHING';

-- -----------------------------------------------------------------------------
-- 7. BATTLE REPORTS (immutable combat audit records)
-- -----------------------------------------------------------------------------
CREATE TABLE battle_reports (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kingdom_id          INTEGER NOT NULL,
    attacker_player_id  UUID NOT NULL REFERENCES players(id),
    defender_player_id  UUID REFERENCES players(id), -- NULL for NPC monsters/tiles
    target_tile_id      TEXT NOT NULL,
    combat_seed         BIGINT NOT NULL,
    victory             BOOLEAN NOT NULL,
    counter_multiplier  NUMERIC(4, 3) NOT NULL,
    attacker_initial    JSONB NOT NULL,
    attacker_lost       JSONB NOT NULL,
    attacker_wounded    JSONB NOT NULL,
    defender_initial    JSONB NOT NULL,
    defender_lost       JSONB NOT NULL,
    defender_wounded    JSONB NOT NULL,
    loot_json           JSONB NOT NULL,
    replay_hash         CHAR(64) NOT NULL, -- SHA-256 of deterministic resolution
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_reports_attacker ON battle_reports (attacker_player_id, created_at DESC);
CREATE INDEX idx_reports_defender ON battle_reports (defender_player_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 8. IDEMPOTENCY LEDGER (IAP webhooks, reward claims, anti-replay)
-- -----------------------------------------------------------------------------
CREATE TABLE idempotency_keys (
    idempotency_key     VARCHAR(128) PRIMARY KEY,
    player_id           UUID REFERENCES players(id) ON DELETE SET NULL,
    endpoint            VARCHAR(64) NOT NULL,
    response_code       INTEGER NOT NULL,
    response_body       JSONB NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 9. TELEMETRY EVENTS (partition-ready append-only analytics)
-- -----------------------------------------------------------------------------
CREATE TABLE telemetry_events (
    id                  BIGSERIAL PRIMARY KEY,
    event_name          VARCHAR(48) NOT NULL,
    player_id           UUID,
    kingdom_id          INTEGER NOT NULL DEFAULT 1,
    payload             JSONB NOT NULL,
    occurred_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_telemetry_name_time ON telemetry_events (event_name, occurred_at DESC);
