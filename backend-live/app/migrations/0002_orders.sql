CREATE TABLE orders (
 id TEXT PRIMARY KEY NOT NULL,
 tracking_token TEXT NOT NULL,
 request_key TEXT NOT NULL UNIQUE,
 fingerprint TEXT NOT NULL,
 customer_name TEXT NOT NULL,
 items_json TEXT NOT NULL,
 notes TEXT NOT NULL,
 pickup TEXT NOT NULL,
 status TEXT DEFAULT 'new' NOT NULL,
 ip_hash TEXT NOT NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);

CREATE INDEX orders_created_at_idx ON orders (created_at);

CREATE INDEX orders_ip_created_idx ON orders (ip_hash, created_at);

CREATE TABLE admin_access (id INTEGER PRIMARY KEY CHECK (id = 1), token_hash TEXT NOT NULL, bootstrap_token TEXT, created_at TEXT NOT NULL);
CREATE TABLE admin_sessions (token_hash TEXT PRIMARY KEY NOT NULL, expires_at TEXT NOT NULL);
CREATE TABLE auth_attempts (ip_hash TEXT PRIMARY KEY NOT NULL, window_start TEXT NOT NULL, attempts INTEGER NOT NULL);
