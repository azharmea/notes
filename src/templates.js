// রেডিমেড টেমপ্লেট। প্রতিটি লেখা [বাংলা, English, العربية]। আসল টেমপ্লেট এখানেই থাকে; চাপ দিলে তার কপি নতুন নোট হয়।
// হিসাবের লাইনের শব্দ ("মোট আয়=", "নগদ দিলাম", "বাকি থাকল=") calc.js-এর তালিকার সাথে বাঁধা: বদলালে tests/unit.mjs চালান।
import { h, icon, sheet, toast } from './ui.js';
import { t, num } from './i18n.js';
import { dmy } from './tarikh.js';

export const LANGS = [['bn', 'বাংলা'], ['en', 'English'], ['ar', 'العربية']];
const H = (...x) => ['h', x], P = (...x) => ['p', x], K = (...x) => ['k', x], I = (...x) => ['li', x], Q = (...x) => ['task', x]; // শিরোনাম, লাইন, মোটা লাইন, বিন্দু, টিক
const gap = P('', '', '');
const seller = [H('সেলসম্যান: ', 'Salesman: ', 'المندوب: '), P('কোম্পানি ও ফোন: ', 'Company and phone: ', 'الشركة والهاتف: '), P('পণ্য ', 'Item ', 'صنف '), P('পণ্য ', 'Item ', 'صنف '), P('পণ্য ', 'Item ', 'صنف '),
  K('মোট ক্রয়=', 'Total purchase=', 'إجمالي المشتريات='), P('আগের বাকি ', 'Previous due ', 'دين سابق '), P('নগদ দিলাম ', 'Cash paid ', 'النقد المدفوع '), K('বাকি থাকল=', 'Balance due=', 'المتبقي=')];

// g: ভাগ, w: শিরোনামে তারিখ (day/month), c: রং, p: কাগজ, r: হিসাবের নিয়মের কার্ড
export const TPL = [
  { id: 'daily', g: 0, ic: 'wallet', w: 'day', c: 2, r: 1, name: ['প্রতিদিনের হিসাব', 'Daily accounts', 'حساب اليوم'], sub: ['আয়, খরচ, হাতে থাকল', 'Income, expenses, balance', 'الدخل والمصروف والرصيد'], body: [
    P('আগের জের ', 'Opening balance ', 'رصيد سابق '), H('আয়', 'Income', 'الدخل'), P('বেতন ', 'Salary ', 'الراتب '), P('বিক্রি ', 'Sales ', 'المبيعات '), P('অন্য আয় ', 'Other income ', 'دخل آخر '), K('মোট আয়=', 'Total income=', 'إجمالي الدخل='),
    H('খরচ', 'Expenses', 'المصروفات'), P('বাজার ', 'Groceries ', 'البقالة '), P('যাতায়াত ', 'Transport ', 'المواصلات '), P('খাওয়া ', 'Food ', 'الطعام '), P('অন্য খরচ ', 'Other expenses ', 'مصروفات أخرى '), K('মোট খরচ=', 'Total expenses=', 'إجمالي المصروفات='),
    H('দিন শেষে', 'End of the day', 'آخر اليوم'), K('হাতে থাকল=', 'Balance=', 'الرصيد=')] },
  { id: 'month', g: 0, ic: 'calendar', w: 'month', c: 3, r: 1, name: ['মাসের খরচ', 'Monthly budget', 'ميزانية الشهر'], sub: ['ঘর, পরিবার, সঞ্চয়', 'Home, family, savings', 'البيت والأسرة والادخار'], body: [
    P('আগের জের ', 'Opening balance ', 'رصيد سابق '), H('আয়', 'Income', 'الدخل'), P('বেতন ', 'Salary ', 'الراتب '), P('ব্যবসা ', 'Business ', 'التجارة '), K('মোট আয়=', 'Total income=', 'إجمالي الدخل='),
    H('ঘরের খরচ', 'Home', 'مصروفات البيت'), P('বাসা ভাড়া ', 'Rent ', 'الإيجار '), P('বিদ্যুৎ, গ্যাস ও পানি ', 'Electricity, gas and water ', 'الكهرباء والغاز والماء '), P('মোবাইল ও ইন্টারনেট ', 'Phone and internet ', 'الهاتف والإنترنت '), P('বাজার ', 'Groceries ', 'البقالة '), K('মোট ঘরের খরচ=', 'Total home expenses=', 'إجمالي مصروفات البيت='),
    H('অন্য খরচ', 'Other', 'مصروفات أخرى'), P('যাতায়াত ', 'Transport ', 'المواصلات '), P('চিকিৎসা ', 'Medical ', 'العلاج '), P('পড়াশোনা ', 'Education ', 'التعليم '), P('বাড়িতে পাঠানো ', 'Sent to family ', 'حوالة للأهل '), P('সদকা ', 'Charity ', 'صدقة '), K('মোট অন্য খরচ=', 'Total other expenses=', 'إجمالي مصروفات أخرى='),
    H('মাস শেষে', 'End of the month', 'آخر الشهر'), K('হাতে থাকল=', 'Balance=', 'الرصيد=')] },
  { id: 'bazar', g: 0, ic: 'basket', w: 'day', c: 4, r: 2, name: ['বাজারের তালিকা', 'Shopping list', 'قائمة المشتريات'], sub: ['টিক দিন, মোট নিজে হবে', 'Tick off, total adds itself', 'علّم والمجموع يُحسب'], body: [
    Q('চাল ', 'Rice ', 'أرز '), Q('ডাল ', 'Lentils ', 'عدس '), Q('তেল ', 'Oil ', 'زيت '), Q('সবজি ', 'Vegetables ', 'خضار '), Q('মাছ বা মাংস ', 'Fish or meat ', 'سمك أو لحم '), Q('', '', ''), K('মোট=', 'Total=', 'المجموع=')] },
  { id: 'sales', g: 0, ic: 'store', w: 'day', c: 5, r: 1, name: ['দোকানের দৈনিক বিক্রি', 'Daily shop sales', 'مبيعات المحل اليومية'], sub: ['নগদ এলো, গেল, ক্যাশ মেলানো', 'Cash in, cash out, closing', 'النقد الداخل والخارج'], body: [
    P('সকালে হাতে ছিল ', 'Opening cash ', 'رصيد أول اليوم '), H('নগদ এলো', 'Cash in', 'النقد الداخل'), P('নগদ বিক্রি ', 'Cash sales ', 'مبيعات نقدية '), P('পুরোনো বাকি আদায় ', 'Old dues collected ', 'ديون محصّلة '), K('মোট নগদ আয়=', 'Total cash income=', 'إجمالي الدخل النقدي='),
    H('নগদ গেল', 'Cash out', 'النقد الخارج'), P('মাল কেনা ', 'Stock bought ', 'شراء بضاعة '), P('দোকানের খরচ ', 'Shop costs ', 'مصاريف المحل '), K('মোট নগদ খরচ=', 'Total cash expenses=', 'إجمالي المصروفات النقدية='),
    H('ক্যাশ মেলানো', 'Closing cash', 'إقفال الصندوق'), K('হাতে থাকল=', 'Cash in hand=', 'الرصيد='),
    H('নগদের বাইরে', 'Not in cash', 'خارج النقد'), P('কার্ড বা বিকাশে বিক্রি ', 'Card or wallet sales ', 'مبيعات بالبطاقة '), P('বাকিতে বিক্রি ', 'Sold on credit ', 'مبيعات بالدين '), K('মোট=', 'Total=', 'المجموع=')] },
  { id: 'buy', g: 0, ic: 'truck', w: 'day', c: 1, r: 3, name: ['মাল ক্রয়', 'Stock purchase', 'شراء البضاعة'], sub: ['সেলসম্যান ধরে, নগদ ও বাকি', 'By salesman, cash and due', 'حسب المندوب، نقد ودين'], body: [
    ...seller, ...seller, ...seller, H('সব সেলসম্যান মিলিয়ে', 'All salesmen', 'كل المندوبين'), K('সব মিলিয়ে ক্রয়=', 'Overall purchase=', 'مجمل المشتريات='), K('সব মিলিয়ে নগদ=', 'Overall cash=', 'مجمل النقد='), K('সব মিলিয়ে বাকি=', 'Overall due=', 'مجمل المتبقي=')] },
  { id: 'baki', g: 0, ic: 'users', c: 6, r: 4, name: ['বাকির খাতা', 'Credit book', 'دفتر الديون'], sub: ['কে নিল, কে দিল, কত বাকি', 'Who took, who paid, what is due', 'من أخذ ومن دفع والمتبقي'], body: [
    H('কে কত নিল', 'Taken on credit', 'من أخذ بالدين'), P('নাম ', 'Name ', 'الاسم '), P('নাম ', 'Name ', 'الاسم '), P('নাম ', 'Name ', 'الاسم '), K('মোট বাকি=', 'Total credit=', 'إجمالي الدين='),
    H('কে কত দিল', 'Paid back', 'من دفع'), P('নাম ', 'Name ', 'الاسم '), P('নাম ', 'Name ', 'الاسم '), K('মোট জমা=', 'Total paid=', 'إجمالي المدفوع='), H('এখনো পাওনা', 'Still to collect', 'ما بقي'), K('বাকি থাকল=', 'Balance due=', 'المتبقي=')] },
  { id: 'dars', g: 1, ic: 'quoteBook', w: 'day', c: 1, p: 3, name: ['দরসের নোট', 'Lesson notes', 'ملاحظات الدرس'], sub: ['উস্তাদ, মূল কথা, করণীয়', 'Teacher, points, to do', 'الأستاذ والفوائد والعمل'], body: [
    K('উস্তাদ: ', 'Teacher: ', 'الأستاذ: '), H('মূল কথা', 'Main points', 'أهم النقاط'), I('', '', ''), H('আয়াত ও হাদিস', 'Verses and hadith', 'الآيات والأحاديث'), gap, H('যা করতে হবে', 'To do', 'ما يجب عمله'), Q('', '', ''), H('প্রশ্ন', 'Questions', 'أسئلة'), gap] },
  { id: 'khutba', g: 1, ic: 'mic', w: 'day', c: 3, p: 3, name: ['খুতবা বা বয়ান', 'Khutbah or talk', 'خطبة أو كلمة'], sub: ['শুরু থেকে দোয়া পর্যন্ত', 'From opening to dua', 'من الافتتاح إلى الدعاء'], body: [
    K('বিষয়: ', 'Topic: ', 'الموضوع: '), H('শুরুর কথা', 'Opening', 'المقدمة'), gap, H('আয়াত', 'Verse', 'الآية'), gap, H('হাদিস ও তার সূত্র', 'Hadith and its source', 'الحديث ومصدره'), gap, H('মূল কথা', 'Main points', 'النقاط الرئيسة'), I('', '', ''), I('', '', ''), I('', '', ''), H('ঘটনা বা উদাহরণ', 'Story or example', 'قصة أو مثال'), gap, H('আজ থেকে যা করব', 'What we will do from today', 'ما نعمل به من اليوم'), Q('', '', ''), H('দোয়া', 'Dua', 'الدعاء'), gap] },
  { id: 'kitab', g: 1, ic: 'book', c: 6, p: 1, name: ['কিতাবের সারাংশ', 'Book summary', 'ملخص كتاب'], sub: ['লেখক, মূল কথা, উদ্ধৃতি', 'Author, points, quotes', 'المؤلف والفوائد والنقول'], body: [
    K('কিতাব: ', 'Book: ', 'الكتاب: '), K('লেখক: ', 'Author: ', 'المؤلف: '), K('খণ্ড ও পৃষ্ঠা: ', 'Volume and page: ', 'الجزء والصفحة: '), H('এক কথায়', 'In one sentence', 'في جملة واحدة'), gap, H('মূল কথা', 'Main points', 'أهم الفوائد'), I('', '', ''), I('', '', ''), H('উদ্ধৃতি', 'Quotes', 'نقول'), gap, H('আমার প্রশ্ন', 'My questions', 'أسئلتي'), gap] },
  { id: 'amal', g: 1, ic: 'check', w: 'day', c: 2, name: ['প্রতিদিনের আমল ও হিফজ', 'Daily worship and hifz', 'العبادة والحفظ اليومي'], sub: ['নামাজ, তিলাওয়াত, জিকির', 'Prayer, recitation, dhikr', 'الصلاة والتلاوة والذكر'], body: [
    H('পাঁচ ওয়াক্ত', 'Five prayers', 'الصلوات الخمس'), Q('ফজর', 'Fajr', 'الفجر'), Q('যোহর', 'Dhuhr', 'الظهر'), Q('আসর', 'Asr', 'العصر'), Q('মাগরিব', 'Maghrib', 'المغرب'), Q('এশা', 'Isha', 'العشاء'), H('সুন্নত ও নফল', 'Sunnah and nafl', 'السنن والنوافل'), Q('নিয়মিত সুন্নত', 'Regular sunnah prayers', 'السنن الرواتب'), Q('বিতর', 'Witr', 'الوتر'), Q('চাশত', 'Duha', 'الضحى'), Q('তাহাজ্জুদ', 'Tahajjud', 'التهجد'),
    H('কুরআন ও হিফজ', 'Quran and hifz', 'القرآن والحفظ'), Q('তিলাওয়াত: ', 'Recitation: ', 'التلاوة: '), Q('নতুন সবক: ', 'New lesson: ', 'الحفظ الجديد: '), Q('সবকি: ', 'Recent revision: ', 'المراجعة القريبة: '), Q('মনজিল: ', 'Old revision: ', 'المراجعة البعيدة: '), H('জিকির ও দোয়া', 'Dhikr and dua', 'الأذكار'), Q('সকালের জিকির', 'Morning dhikr', 'أذكار الصباح'), Q('সন্ধ্যার জিকির', 'Evening dhikr', 'أذكار المساء'), Q('ঘুমের আগের দোয়া', 'Dua before sleep', 'أذكار النوم'), H('নিজের হিসাব', 'Looking back', 'محاسبة النفس'), P('আজ যা ভালো হলো: ', 'What went well: ', 'ما أحسنت فيه: '), P('কাল যা ঠিক করব: ', 'What to fix tomorrow: ', 'ما أصلحه غدًا: ')] },
  { id: 'todo', g: 2, ic: 'check', w: 'day', c: 4, name: ['কাজের তালিকা', 'To-do list', 'قائمة المهام'], sub: ['আজ, এই সপ্তাহে, পরে', 'Today, this week, later', 'اليوم وهذا الأسبوع ولاحقًا'], body: [
    H('আজই', 'Today', 'اليوم'), Q('', '', ''), Q('', '', ''), H('এই সপ্তাহে', 'This week', 'هذا الأسبوع'), Q('', '', ''), H('পরে', 'Later', 'لاحقًا'), Q('', '', '')] },
  { id: 'safar', g: 2, ic: 'bag', c: 3, r: 2, name: ['সফরের প্রস্তুতি', 'Travel checklist', 'الاستعداد للسفر'], sub: ['কাগজ, ব্যাগ, খরচ', 'Papers, bag, costs', 'الأوراق والحقيبة والتكاليف'], body: [
    H('কাগজপত্র', 'Papers', 'الأوراق'), Q('পাসপোর্ট ও ভিসা', 'Passport and visa', 'الجواز والتأشيرة'), Q('টিকিট', 'Ticket', 'التذكرة'), Q('পরিচয়পত্র', 'ID card', 'الهوية'), Q('টাকা ও কার্ড', 'Money and cards', 'النقود والبطاقات'), H('ব্যাগ', 'Bag', 'الحقيبة'), Q('কাপড়', 'Clothes', 'الملابس'), Q('ওষুধ', 'Medicine', 'الأدوية'), Q('চার্জার', 'Charger', 'الشاحن'), Q('জায়নামাজ', 'Prayer mat', 'سجادة الصلاة'), H('বের হওয়ার আগে', 'Before leaving', 'قبل الخروج'), Q('গ্যাস ও বিদ্যুৎ বন্ধ', 'Gas and lights off', 'إغلاق الغاز والكهرباء'), Q('সফরের দোয়া', 'Travel dua', 'دعاء السفر'), H('খরচ', 'Costs', 'التكاليف'), P('ভাড়া ', 'Fare ', 'أجرة السفر '), P('থাকা ', 'Stay ', 'السكن '), P('খাবার ', 'Food ', 'الطعام '), K('মোট খরচ=', 'Total expenses=', 'إجمالي المصروفات=')] },
  { id: 'meet', g: 2, ic: 'users', w: 'day', c: 5, name: ['মিটিং বা আলোচনা', 'Meeting notes', 'محضر اجتماع'], sub: ['সিদ্ধান্ত, কে কী করবে', 'Decisions, who does what', 'القرارات ومن يعمل ماذا'], body: [
    K('বিষয়: ', 'Topic: ', 'الموضوع: '), K('কারা ছিলেন: ', 'Present: ', 'الحاضرون: '), H('আলোচনা', 'Discussion', 'النقاش'), I('', '', ''), I('', '', ''), H('সিদ্ধান্ত', 'Decisions', 'القرارات'), I('', '', ''), H('কে কী করবে', 'Who does what', 'المهام'), Q('', '', ''), Q('', '', ''), K('পরের বৈঠক: ', 'Next meeting: ', 'الاجتماع القادم: ')] },
];
const GROUPS = [['হিসাব', 'Accounts', 'الحسابات'], ['ইলম ও আমল', 'Knowledge and worship', 'العلم والعمل'], ['দৈনন্দিন', 'Everyday', 'كل يوم']];

/* ---------- হিসাবের নিয়মের কার্ড: নোটের উপরে দেখায়, নোটের লেখার অংশ নয় ---------- */
const RT = ['হিসাব ঠিক রাখার নিয়ম', 'How to keep the sums right', 'كيف يبقى الحساب صحيحًا'], OKW = ['ঠিক', 'Right', 'صحيح'], NOW = ['ভুল', 'Wrong', 'خطأ'], GOT = ['বুঝেছি', 'Got it', 'فهمت'];
const ONE = ['এক লাইনে একটাই জিনিস লিখুন, আর টাকার অঙ্ক দিন লাইনের একদম শেষে।', 'One thing per line, with the amount at the very end of the line.', 'شيء واحد في كل سطر، والمبلغ في آخر السطر تمامًا.'];
const EQ = s => [`${s[0]} লেখাটা মুছবেন না। টাকা লিখলেই যোগ নিজে হয়, পরে বদলালে মোটও বদলায়।`, `Keep the ${s[1]} line. It adds up as you type and changes when an amount changes.`, `لا تحذف سطر ${s[2]}، فهو يُحسب تلقائيًا ويتغير كلما غيّرت مبلغًا.`];
const ABOVE = ['নতুন কিছু যোগ করলে মোটের লাইনের উপরে লিখুন, নিচে নয়।', 'Add new lines above the total line, not below it.', 'أضف الأسطر الجديدة فوق سطر المجموع لا تحته.'];
const SEE = ['যে সংখ্যা ধরা হয়েছে তার নিচে দাগ পড়ে। দাগ না পড়লে লাইনটা ঠিক করে লিখুন।', 'Counted amounts are underlined. If one is not, rewrite that line.', 'المبالغ المحسوبة تحتها خط. إن لم يظهر الخط فأعد كتابة السطر.'];
const EX = [['চাল ৫ কেজি ৪৫০', 'Rice 5 kg 450', 'أرز ٥ كجم ٤٥٠'], ['৪৫০ টাকায় ৫ কেজি চাল', '450 for 5 kg rice', '٤٥٠ ثمن ٥ كجم أرز']];
const RULES = {
  1: { l: [ONE, EQ(['"মোট আয়=" ও "মোট খরচ="', '“Total income=” and “Total expenses=”', '«إجمالي الدخل=» و«إجمالي المصروفات=»']), ABOVE, ['আয় লিখুন আয়ের ভাগে, খরচ লিখুন খরচের ভাগে। "হাতে থাকল=" নিজে বিয়োগ করে।', 'Put income under Income and spending under Expenses. The balance is worked out for you.', 'اكتب الدخل في قسم الدخل والمصروف في قسم المصروفات، والرصيد يُحسب وحده.'], SEE], x: EX },
  2: { l: [ONE, EQ(['"মোট="', '“Total=”', '«المجموع=»']), ABOVE, SEE], x: EX },
  3: { l: [['পণ্যের নাম লিখে পরিমাণ x দর= দিন, দাম নিজে বের হবে।', 'Write the item, then quantity x price= and the amount appears.', 'اكتب الصنف ثم الكمية x السعر= فيظهر الثمن.'], ['যত নগদ দিলেন তা "নগদ দিলাম" লাইনে, পুরোনো বাকি "আগের বাকি" লাইনে লিখুন।', 'Put what you paid on the “Cash paid” line and any old due on “Previous due”.', 'اكتب ما دفعته في سطر «النقد المدفوع» والدين القديم في «دين سابق».'], ['"মোট ক্রয়=" আর "বাকি থাকল=" মুছবেন না, দুটোই নিজে হিসাব হয়।', 'Keep the “Total purchase=” and “Balance due=” lines. Both are worked out for you.', 'لا تحذف سطري «إجمالي المشتريات=» و«المتبقي=» فهما يُحسبان تلقائيًا.'], ['সেলসম্যান বেশি হলে একটা ভাগ কপি করে "সব সেলসম্যান মিলিয়ে" লেখার উপরে বসান।', 'For more salesmen, copy one section and paste it above “All salesmen”.', 'لمندوب آخر انسخ قسمًا كاملًا وألصقه فوق «كل المندوبين».'], SEE], x: [['বিস্কুট ১০x১২০=১২০০', 'Biscuits 10x120=1200', 'بسكويت ١٠x١٢٠=١٢٠٠'], ['বিস্কুট ১০ কার্টন ১২০ করে', 'Biscuits 10 cartons 120 each', 'بسكويت ١٠ كراتين بسعر ١٢٠ للواحد']] },
  4: { l: [['আগে নাম, পরে কী নিল, সবশেষে টাকা।', 'Name first, then what was taken, and the amount last.', 'الاسم أولًا ثم ما أخذه ثم المبلغ في الآخر.'], ['কেউ টাকা দিলে আগের লাইন বদলাবেন না, "কে কত দিল" ভাগে নতুন লাইন লিখুন।', 'When someone pays, leave the old line and add a new one under “Paid back”.', 'إذا دفع أحد فلا تغيّر السطر القديم، بل أضف سطرًا في قسم «من دفع».'], EQ(['"মোট বাকি=" ও "মোট জমা="', '“Total credit=” and “Total paid=”', '«إجمالي الدين=» و«إجمالي المدفوع=»']), ABOVE, SEE], x: [['করিম, চাল ও ডাল ৬৫০', 'Karim, rice and lentils 650', 'كريم، أرز وعدس ٦٥٠'], ['করিম ৬৫০ চাল ও ডাল', 'Karim 650 rice and lentils', 'كريم ٦٥٠ أرز وعدس']] },
};
const at = l => Math.max(0, LANGS.findIndex(x => x[0] === l)), dirL = l => l === 'ar' ? 'rtl' : 'ltr';
const hide = () => { try { return localStorage.getItem('ilm-rule') || ''; } catch { return ''; } }, mark = v => { try { localStorage.setItem('ilm-rule', v); } catch {} };
export function card(n) {
  const [id, l] = String(n.tpl || '').split(':'), T = TPL.find(x => x.id === id), R = T && RULES[T.r]; if (!R || n.deleted) return null;
  const i = at(l), key = `[${T.r}]`, d = h('details', { class: 'rule', lang: l, dir: dirL(l), open: hide().includes(key) ? null : true }, h('summary', {}, icon('calc'), h('strong', {}, RT[i])),
    h('ol', {}, R.l.map(x => h('li', {}, x[i]))), h('div', { class: 'rex' }, [[OKW, R.x[0], 'y'], [NOW, R.x[1], 'n']].map(([w, x, c]) => h('p', { class: c }, h('b', {}, icon(c === 'y' ? 'tick' : 'x'), w[i]), h('span', {}, x[i])))),
    h('button', { type: 'button', class: 'plain', onclick: () => { d.open = false; if (!hide().includes(key)) mark(hide() + key); } }, GOT[i]));
  return d;
}

/* ---------- টেমপ্লেট থেকে নোট ---------- */
const text = (s, bold) => s ? [{ type: 'text', text: s, ...(bold && { marks: [{ type: 'bold' }] }) }] : undefined, para = (s, b) => ({ type: 'paragraph', ...(s && { content: text(s, b) }) });
export function build(T, l, day = new Date()) {
  const i = at(l), out = []; let list = null;
  for (const [k, x] of T.body) {
    if (k === 'li' || k === 'task') { const type = k === 'li' ? 'bulletList' : 'taskList'; if (list?.type !== type) out.push(list = { type, content: [] }); list.content.push(k === 'li' ? { type: 'listItem', content: [para(x[i])] } : { type: 'taskItem', attrs: { checked: false }, content: [para(x[i])] }); continue; }
    list = null; out.push(k === 'h' ? { type: 'heading', attrs: { level: 2 }, content: text(x[i]) } : para(x[i], k === 'k'));
  }
  return { title: named(T.name[i], T.w, l, day), doc: { type: 'doc', content: out }, color: T.c, paper: T.p || 0, tpl: `${T.id}:${LANGS[i][0]}` };
}
export const named = (name, w, l, day = new Date()) => !w ? name : `${name}${l === 'ar' ? '،' : ','} ${w === 'month' ? new Intl.DateTimeFormat({ bn: 'bn-BD', ar: 'ar-SA-u-ca-gregory-nu-arab', en: 'en-GB' }[l], { month: 'long', year: 'numeric' }).format(day) : dmy(l, day)}`;

// ফুল স্ক্রিন তালিকা। use({title, doc, color, paper, tpl}), mine: নিজের টেমপ্লেট (নোট), edit(id), drop(id)
export function gallery(lang, { mine, use, edit, drop }) {
  let l = lang; const body = h('div', { class: 'tbox' });
  const thumb = (rows, i) => h('span', { class: 'tth', 'aria-hidden': 'true' }, rows.slice(0, 8).map(([k, x]) => h('i', { class: 't' + k }, x[i] || '\u00a0')));
  const tile = (T, i) => h('button', { type: 'button', class: 'tcard k' + T.c, 'data-t': T.id, onclick: () => { d.close(); use(build(T, l)); } }, thumb(T.body, i), h('strong', {}, icon(T.ic), h('span', {}, T.name[i])), h('small', {}, T.sub[i]));
  const own = n => h('div', { class: 'tcard own k' + (n.color || 4) }, h('button', { type: 'button', class: 'tuse', onclick: () => { d.close(); use({ title: n.title, doc: n.doc, color: n.color, paper: n.paper, tpl: n.tpl, own: true }); } }, h('span', { class: 'tth', 'aria-hidden': 'true' }, n.text.split('\n').filter(x => x.trim()).slice(0, 8).map(x => h('i', { class: 'tp', dir: 'auto' }, x))), h('strong', {}, icon('pin'), h('span', { dir: 'auto' }, n.title || t('untitled')))), h('div', { class: 'tact' }, h('button', { type: 'button', class: 'plain', onclick: () => { d.close(); edit(n.id); } }, t('tplEdit')), h('button', { type: 'button', class: 'plain', onclick: async () => { await drop(n.id); draw(); } }, t('del'))));
  const draw = () => { const i = at(l), my = mine(); body.lang = l; body.dir = dirL(l);
    body.replaceChildren(h('div', { class: 'seg tlang', role: 'group', 'aria-label': t('language') }, LANGS.map(([k, n]) => h('button', { type: 'button', lang: k, 'aria-pressed': String(k === l), onclick: () => { l = k; draw(); } }, n))),
      ...GROUPS.map((g, k) => h('section', {}, h('h3', {}, g[i]), h('div', { class: 'tgrid' }, TPL.filter(x => x.g === k).map(x => tile(x, i))))),
      h('section', { dir: document.documentElement.dir || 'ltr' }, h('h3', {}, t('tplMine')), my.length ? h('div', { class: 'tgrid' }, my.map(own)) : h('p', { class: 'tnone' }, t('tplNone')))); };
  const d = sheet(t('tpls'), body, { class: 'full' }); draw(); return d;
}
