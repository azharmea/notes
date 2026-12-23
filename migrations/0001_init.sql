CREATE TABLE users (
  id TEXT PRIMARY KEY, username TEXT UNIQUE, name TEXT NOT NULL DEFAULT '', email TEXT, email_ok INTEGER NOT NULL DEFAULT 0,
  google TEXT UNIQUE, pw TEXT, seq INTEGER NOT NULL DEFAULT 0, used INTEGER NOT NULL DEFAULT 0,
  paid_until INTEGER NOT NULL DEFAULT 0, blocked INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, seen INTEGER NOT NULL DEFAULT 0);
CREATE UNIQUE INDEX users_email ON users(email) WHERE email_ok = 1;
CREATE TABLE sessions (id TEXT PRIMARY KEY, user TEXT NOT NULL, pub TEXT NOT NULL, device TEXT NOT NULL, created INTEGER NOT NULL, seen INTEGER NOT NULL, revoked INTEGER NOT NULL DEFAULT 0);
CREATE INDEX sessions_user ON sessions(user);
CREATE TABLE codes (user TEXT NOT NULL, purpose TEXT NOT NULL, email TEXT NOT NULL, hash TEXT NOT NULL, expires INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user, purpose));
CREATE TABLE limits (k TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL);
CREATE TABLE items (user TEXT NOT NULL, kind TEXT NOT NULL, id TEXT NOT NULL, seq INTEGER NOT NULL, rev INTEGER NOT NULL, gone INTEGER NOT NULL DEFAULT 0, data TEXT, file TEXT, size INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user, kind, id));
CREATE INDEX items_seq ON items(user, seq);
CREATE TABLE assets (user TEXT NOT NULL, id TEXT NOT NULL, note TEXT NOT NULL, type TEXT NOT NULL, size INTEGER NOT NULL, PRIMARY KEY (user, id));
CREATE INDEX assets_note ON assets(user, note);
CREATE TABLE payments (id TEXT PRIMARY KEY, user TEXT NOT NULL, plan TEXT NOT NULL, months INTEGER NOT NULL, price TEXT NOT NULL, method TEXT NOT NULL, trx TEXT NOT NULL, sender TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', note TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, decided INTEGER NOT NULL DEFAULT 0);
CREATE UNIQUE INDEX payments_trx ON payments(method, trx) WHERE status != 'rejected';
CREATE INDEX payments_status ON payments(status, created);
CREATE INDEX payments_user ON payments(user, created);
CREATE TABLE settings (k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TRIGGER items_ai AFTER INSERT ON items BEGIN UPDATE users SET used = used + NEW.size WHERE id = NEW.user; END;
CREATE TRIGGER items_au AFTER UPDATE OF size ON items BEGIN UPDATE users SET used = used + NEW.size - OLD.size WHERE id = NEW.user; END;
CREATE TRIGGER items_ad AFTER DELETE ON items BEGIN UPDATE users SET used = used - OLD.size WHERE id = OLD.user; END;
CREATE TRIGGER assets_ai AFTER INSERT ON assets BEGIN UPDATE users SET used = used + NEW.size WHERE id = NEW.user; END;
CREATE TRIGGER assets_ad AFTER DELETE ON assets BEGIN UPDATE users SET used = used - OLD.size WHERE id = OLD.user; END;
