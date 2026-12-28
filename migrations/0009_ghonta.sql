-- নোটিফিকেশনের ইতিহাস: ping এখন ৯০ দিন থাকে। txt: অ্যাডমিনের একজনকে পাঠানো বার্তা; users.rung: ঘণ্টায় শেষ দেখা নম্বর, তাই এক ফোনে দেখলে অন্য ফোনেও দেখা ধরা হয়
ALTER TABLE ping ADD COLUMN txt TEXT;
ALTER TABLE users ADD COLUMN rung INTEGER NOT NULL DEFAULT 0;
