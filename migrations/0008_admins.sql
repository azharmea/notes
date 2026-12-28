-- অ্যাডমিন দল। প্রধান এখানে থাকেন না: তিনি ADMIN_EMAIL, তাঁকে কেউ বাদ দিতে পারে না। role: full পূর্ণ, help সহকারী; mail: পেমেন্ট ও অভিযোগের ইমেইল পাবেন কি না
CREATE TABLE admins (email TEXT PRIMARY KEY, role TEXT NOT NULL CHECK (role IN ('full','help')), mail INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL);
-- কে কখন কী করেছেন; শুধু যোগ হয়, বদলায় না, মোছে না
CREATE TABLE admlog (n INTEGER PRIMARY KEY AUTOINCREMENT, who TEXT NOT NULL, what TEXT NOT NULL, about TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL);
CREATE TRIGGER admlog_keep BEFORE DELETE ON admlog BEGIN SELECT RAISE(ABORT, 'admlog: locked'); END;
CREATE TRIGGER admlog_same BEFORE UPDATE ON admlog BEGIN SELECT RAISE(ABORT, 'admlog: locked'); END;
