-- পাকা নোট: দুজনের লেনদেনের খাতা। paka_log-এর কোনো সারি বদলানো বা মোছা যায় না: নিচের পাহারা (trigger) ডাটাবেসের ভেতরেই তা আটকায়।
-- paka: খাতার মাথা। a খুলেছেন, b যোগ দিয়েছেন। invite: b-এর একবারের ডাক। link: বাইরের পাঠকের লিঙ্ক। sum: তালিকার জন্য সারাংশ, আসল হিসাব সবসময় log থেকে
CREATE TABLE paka (id TEXT PRIMARY KEY, a TEXT NOT NULL, b TEXT, cur TEXT NOT NULL, lang TEXT NOT NULL DEFAULT 'bn', invite TEXT UNIQUE, link TEXT NOT NULL UNIQUE, blocked INTEGER NOT NULL DEFAULT 0, hid_a INTEGER NOT NULL DEFAULT 0, hid_b INTEGER NOT NULL DEFAULT 0, n INTEGER NOT NULL DEFAULT 0, head TEXT NOT NULL DEFAULT '', sum TEXT NOT NULL DEFAULT '{}', created INTEGER NOT NULL);
CREATE INDEX paka_a ON paka(a);
CREATE INDEX paka_b ON paka(b);
-- hash = sha256(book|n|kind|by|ref|at|dig|prev): প্রতিটি আগেরটির সঙ্গে বাঁধা। dig = sha256(salt|লেখা)
CREATE TABLE paka_log (book TEXT NOT NULL, n INTEGER NOT NULL, kind TEXT NOT NULL, by TEXT NOT NULL, ref INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, dig TEXT NOT NULL DEFAULT '', prev TEXT NOT NULL, hash TEXT NOT NULL, key TEXT NOT NULL, PRIMARY KEY (book, n), UNIQUE (book, key));
-- লেখাটুকু আলাদা, যাতে দুজন রাজি হলে শুধু লেখা সরে, শিকল আর তারিখের দাগ অক্ষত থাকে
CREATE TABLE paka_text (book TEXT NOT NULL, n INTEGER NOT NULL, salt TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (book, n));
CREATE TRIGGER paka_log_new BEFORE INSERT ON paka_log WHEN NEW.n != (SELECT n FROM paka WHERE id = NEW.book) + 1 OR NEW.prev != (SELECT head FROM paka WHERE id = NEW.book) BEGIN SELECT RAISE(ABORT, 'paka: chain'); END;
CREATE TRIGGER paka_log_upd BEFORE UPDATE ON paka_log BEGIN SELECT RAISE(ABORT, 'paka: locked'); END;
CREATE TRIGGER paka_log_del BEFORE DELETE ON paka_log WHEN EXISTS (SELECT 1 FROM users u JOIN paka p ON u.id = p.a OR u.id = p.b WHERE p.id = OLD.book) BEGIN SELECT RAISE(ABORT, 'paka: locked'); END;
CREATE TRIGGER paka_text_new BEFORE INSERT ON paka_text WHEN EXISTS (SELECT 1 FROM paka_log WHERE book = NEW.book AND kind = 'wipe_ok' AND ref = NEW.n) BEGIN SELECT RAISE(ABORT, 'paka: wiped'); END;
CREATE TRIGGER paka_text_upd BEFORE UPDATE ON paka_text BEGIN SELECT RAISE(ABORT, 'paka: locked'); END;
CREATE TRIGGER paka_text_del BEFORE DELETE ON paka_text WHEN NOT EXISTS (SELECT 1 FROM paka_log WHERE book = OLD.book AND kind = 'wipe_ok' AND ref = OLD.n) AND EXISTS (SELECT 1 FROM users u JOIN paka p ON u.id = p.a OR u.id = p.b WHERE p.id = OLD.book) BEGIN SELECT RAISE(ABORT, 'paka: locked'); END;
CREATE TRIGGER paka_step BEFORE UPDATE OF n, head ON paka WHEN NEW.n != OLD.n + 1 OR NEW.head != (SELECT hash FROM paka_log WHERE book = OLD.id AND n = NEW.n) BEGIN SELECT RAISE(ABORT, 'paka: chain'); END;
CREATE TRIGGER paka_fix BEFORE UPDATE OF id, a, cur, created ON paka WHEN NEW.id != OLD.id OR NEW.a != OLD.a OR NEW.cur != OLD.cur OR NEW.created != OLD.created BEGIN SELECT RAISE(ABORT, 'paka: locked'); END;
CREATE TRIGGER paka_del BEFORE DELETE ON paka WHEN EXISTS (SELECT 1 FROM users WHERE id = OLD.a OR id = OLD.b) BEGIN SELECT RAISE(ABORT, 'paka: locked'); END;
