CREATE TABLE IF NOT EXISTS search_misses (
  term TEXT NOT NULL,
  day TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY(term, day)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS search_misses_day ON search_misses(day);
