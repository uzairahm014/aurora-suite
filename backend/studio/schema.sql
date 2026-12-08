-- Aurora Studio — relational schema (PostgreSQL dialect).
-- The bundled server keeps the same shape in data/db.json so it runs with no
-- database install. Apply this file unchanged on Postgres when you scale.

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,          -- scrypt: salt:hash (hex)
  display_name  TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'user',  -- user | admin
  created_at    BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS themes (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  author_id   TEXT REFERENCES users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  category    TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  palette     JSONB NOT NULL,
  wallpaper   TEXT NOT NULL,
  font        TEXT NOT NULL,
  icon        TEXT NOT NULL,
  tags        TEXT[] NOT NULL DEFAULT '{}',
  price_cents INTEGER NOT NULL DEFAULT 0,
  published   BOOLEAN NOT NULL DEFAULT TRUE,
  downloads   INTEGER NOT NULL DEFAULT 0,
  created_at  BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id         TEXT PRIMARY KEY,
  theme_id   TEXT NOT NULL REFERENCES themes(id) ON DELETE CASCADE,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating     SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body       TEXT NOT NULL DEFAULT '',
  created_at BIGINT NOT NULL,
  UNIQUE (theme_id, user_id)
);

CREATE TABLE IF NOT EXISTS favorites (
  user_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  theme_id TEXT NOT NULL REFERENCES themes(id) ON DELETE CASCADE,
  added_at BIGINT NOT NULL,
  PRIMARY KEY (user_id, theme_id)
);

CREATE TABLE IF NOT EXISTS downloads (
  id         TEXT PRIMARY KEY,
  theme_id   TEXT NOT NULL REFERENCES themes(id) ON DELETE CASCADE,
  user_id    TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS preferences (
  user_id    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data       JSONB NOT NULL DEFAULT '{}',
  updated_at BIGINT NOT NULL
);

-- Compatibility database: one row per tweak/OS verdict.
CREATE TABLE IF NOT EXISTS compatibility (
  tweak_id    TEXT NOT NULL,
  ios_major   INTEGER NOT NULL,
  requirement TEXT NOT NULL,            -- stock | shortcuts | trollstore | rootless | rootful
  verdict     TEXT NOT NULL,            -- works | blocked
  reason      TEXT NOT NULL,
  PRIMARY KEY (tweak_id, ios_major)
);

CREATE INDEX IF NOT EXISTS themes_search ON themes (category, published);
CREATE INDEX IF NOT EXISTS reviews_theme ON reviews (theme_id);
