-- শেয়ার করা নোট: এখানে শুধু মাথা থাকে, লেখার প্রকাশিত কপি R2-তে (file)
ALTER TABLE users ADD COLUMN bio TEXT NOT NULL DEFAULT '';
CREATE TABLE shares (
  id TEXT PRIMARY KEY, user TEXT NOT NULL, note TEXT NOT NULL, mode TEXT NOT NULL, slug TEXT, title TEXT NOT NULL DEFAULT '', excerpt TEXT NOT NULL DEFAULT '', book TEXT NOT NULL DEFAULT '',
  shots TEXT NOT NULL DEFAULT '[]', lang TEXT NOT NULL DEFAULT 'bn', file TEXT NOT NULL, stamp TEXT NOT NULL,
  hidden INTEGER NOT NULL DEFAULT 0, blocked INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, updated INTEGER NOT NULL);
CREATE UNIQUE INDEX shares_note ON shares(user, note);
CREATE UNIQUE INDEX shares_slug ON shares(user, slug) WHERE slug IS NOT NULL;
CREATE TABLE reports (id TEXT PRIMARY KEY, share TEXT NOT NULL, reason TEXT NOT NULL, words TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0);
CREATE INDEX reports_open ON reports(done, created);
