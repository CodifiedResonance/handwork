CREATE TABLE IF NOT EXISTS course_requests (
  member TEXT NOT NULL,
  skill TEXT NOT NULL,
  area TEXT NOT NULL,
  slot TEXT NOT NULL,
  budget INTEGER NOT NULL CHECK (budget BETWEEN 0 AND 100000),
  expires INTEGER NOT NULL,
  PRIMARY KEY(member, skill)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS course_requests_match ON course_requests(skill,area,slot,expires);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS course_requests_expiry ON course_requests(expires);
