-- ডাক: পাকা নোটের খবর অন্যজনের ফোনে। phones: কোন লগইন করা যন্ত্রে পাঠানো যাবে; sess লগইনটির সঙ্গে বাঁধা, তাই লগআউট হলে ডাকও থামে
CREATE TABLE phones (id TEXT PRIMARY KEY, kind TEXT NOT NULL, addr TEXT NOT NULL, user TEXT NOT NULL, sess TEXT NOT NULL, lang TEXT NOT NULL DEFAULT 'bn', at INTEGER NOT NULL);
CREATE INDEX phones_user ON phones(user);
-- ping: পাঠানো খবরের ছোট তালিকা; ব্রাউজারের ডাকে লেখা থাকে না, সে এখান থেকে নেয়। ৭ দিন পর মোছে
CREATE TABLE ping (n INTEGER PRIMARY KEY AUTOINCREMENT, user TEXT NOT NULL, book TEXT NOT NULL, who TEXT NOT NULL, kind TEXT NOT NULL, cnt INTEGER NOT NULL DEFAULT 1, at INTEGER NOT NULL);
CREATE INDEX ping_user ON ping(user, n);
ALTER TABLE paka ADD COLUMN mute_a INTEGER NOT NULL DEFAULT 0;
ALTER TABLE paka ADD COLUMN mute_b INTEGER NOT NULL DEFAULT 0;
