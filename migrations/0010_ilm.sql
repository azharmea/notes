-- ইলমের বাক্স: লম্বা, সাজানো পাঠ। লেখাটি R2-তে (file), এখানে শুধু তালিকার জন্য যা লাগে।
-- st: wait = সময় বাঁধা, sent = সবার কাছে গেছে। khobor: যে নোটিফিকেশনটি উঠেছিল
CREATE TABLE ilm (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, excerpt TEXT NOT NULL, mins INTEGER NOT NULL DEFAULT 1, file TEXT NOT NULL, st TEXT NOT NULL DEFAULT 'wait', due INTEGER, at INTEGER, edited INTEGER, khobor INTEGER, who TEXT NOT NULL, gone INTEGER NOT NULL DEFAULT 0);
CREATE INDEX ilm_list ON ilm (st, gone, at);
