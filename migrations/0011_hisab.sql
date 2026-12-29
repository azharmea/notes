-- হিসাবের খাতা নোটের মতোই items-এ থাকে (kind 'hisab')। এখানে শুধু মানুষকে দেখানোর লিঙ্ক; পাতা খোলার মুহূর্তে খাতা থেকে পড়া হয়, আলাদা কপি নেই
CREATE TABLE hlinks (id TEXT PRIMARY KEY, user TEXT NOT NULL, book TEXT NOT NULL, who TEXT NOT NULL, lang TEXT NOT NULL DEFAULT 'bn', blocked INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, UNIQUE (user, book));
