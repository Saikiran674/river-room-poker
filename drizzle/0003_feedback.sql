CREATE TABLE IF NOT EXISTS feedback_reports (
 id TEXT PRIMARY KEY, actor TEXT NOT NULL, created INTEGER NOT NULL,
 room TEXT NOT NULL, mode TEXT NOT NULL, body TEXT NOT NULL, details TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS feedback_actor_date ON feedback_reports(actor,created DESC);
