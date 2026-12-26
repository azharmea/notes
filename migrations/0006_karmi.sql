-- কর্মচারীর খাতা (type 'staff'): a মালিক, b কর্মচারী। pub: বাইরের লিঙ্ক খোলা কি না; বেতনের কথা বলে শুরুতে বন্ধ
ALTER TABLE paka ADD COLUMN type TEXT NOT NULL DEFAULT 'duo';
ALTER TABLE paka ADD COLUMN pub INTEGER NOT NULL DEFAULT 1;
CREATE TRIGGER paka_type BEFORE UPDATE OF type ON paka WHEN NEW.type != OLD.type BEGIN SELECT RAISE(ABORT, 'paka: locked'); END;
