-- অ্যাডমিনের পাঠানো খবর। words: {t:{bn,en,ar},b:{bn,en,ar}}; pos: কোন ব্রাউজার পর্যন্ত ডাক গেছে; shown: কয়টি ফোনে নোটিফিকেশন উঠেছে
CREATE TABLE khobor (id INTEGER PRIMARY KEY AUTOINCREMENT, words TEXT NOT NULL, link TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, gone INTEGER NOT NULL DEFAULT 0, pos INTEGER NOT NULL DEFAULT 0, done INTEGER NOT NULL DEFAULT 0, sent INTEGER NOT NULL DEFAULT 0, shown INTEGER NOT NULL DEFAULT 0);
-- নোটিফিকেশন চাওয়া ব্রাউজার। কার ব্রাউজার তা রাখা হয় না
CREATE TABLE pushes (n INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, url TEXT NOT NULL, at INTEGER NOT NULL);
