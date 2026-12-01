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
--> statement-breakpoint
CREATE INDEX orders_created_at_idx ON orders (created_at);
--> statement-breakpoint
CREATE INDEX orders_ip_created_idx ON orders (ip_hash, created_at);
