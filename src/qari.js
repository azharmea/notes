// কারির তালিকা: অ্যাপ ও সার্ভার দুটোই এখান থেকে নেয়। [id, EveryAyah-এর ফোল্ডার, বাংলা, English, العربية]
// শুধু হাফস রেওয়ায়েত (নোটের লেখা হাফস) আর পূর্ণ কুরআন। নতুন যোগ করলে `node scripts/check-qari.mjs` চালান (নেট লাগে)।
export const GROUPS = [
  ['tiG1', [ // মশক: ধীর, স্পষ্ট তাজবিদ
    ['muallim', 'Husary_Muallim_128kbps', 'আল-হুসারি (মুআল্লিম)', 'Al-Husary (Teacher)', 'الحصري (المعلم)'],
    ['husary', 'Husary_128kbps', 'মাহমুদ খলিল আল-হুসারি', 'Mahmoud Khalil Al-Husary', 'محمود خليل الحصري'],
    ['ayman', 'Ayman_Sowaid_64kbps', 'আইমান সুওয়াইদ', 'Ayman Suwaid', 'أيمن سويد'],
    ['minshawi', 'Minshawy_Murattal_128kbps', 'মুহাম্মাদ সিদ্দিক আল-মিনশাবি', 'Al-Minshawi', 'محمد صديق المنشاوي'],
    ['hudhaify', 'Hudhaify_128kbps', 'আলী আল-হুযাইফি', 'Ali Al-Hudhaify', 'علي الحذيفي'],
    ['ayyoub', 'Muhammad_Ayyoub_128kbps', 'মুহাম্মাদ আইয়ুব', 'Muhammad Ayyoub', 'محمد أيوب'],
    ['akhdar', 'Ibrahim_Akhdar_32kbps', 'ইবরাহিম আল-আখদার', 'Ibrahim Al-Akhdar', 'إبراهيم الأخضر'],
    ['basfar', 'Abdullah_Basfar_64kbps', 'আব্দুল্লাহ বাসফার', 'Abdullah Basfar', 'عبد الله بصفر']]],
  ['tiG2', [
    ['afasy', 'Alafasy_128kbps', 'মিশারি রাশিদ আল-আফাসি', 'Mishary Alafasy', 'مشاري راشد العفاسي'],
    ['sudais', 'Abdurrahmaan_As-Sudais_64kbps', 'আব্দুর রহমান আস-সুদাইস', 'Abdurrahman As-Sudais', 'عبد الرحمن السديس'],
    ['shuraym', 'Saood_ash-Shuraym_128kbps', 'সউদ আশ-শুরাইম', 'Saud Ash-Shuraim', 'سعود الشريم'],
    ['maher', 'Maher_AlMuaiqly_64kbps', 'মাহের আল-মুআইকিলি', 'Maher Al-Muaiqly', 'ماهر المعيقلي'],
    ['dussary', 'Yasser_Ad-Dussary_128kbps', 'ইয়াসির আদ-দাওসারি', 'Yasser Ad-Dussary', 'ياسر الدوسري'],
    ['ghamidi', 'Ghamadi_40kbps', 'সাদ আল-গামিদি', 'Saad Al-Ghamdi', 'سعد الغامدي'],
    ['basit', 'Abdul_Basit_Murattal_64kbps', 'আব্দুল বাসিত আব্দুস সামাদ', 'Abdul Basit', 'عبد الباسط عبد الصمد'],
    ['qatami', 'Nasser_Alqatami_128kbps', 'নাসির আল-কাতামি', 'Nasser Al-Qatami', 'ناصر القطامي'],
    ['ajamy', 'ahmed_ibn_ali_al_ajamy_128kbps', 'আহমাদ আল-আজমি', 'Ahmed Al-Ajmi', 'أحمد العجمي'],
    ['shatri', 'Abu_Bakr_Ash-Shaatree_128kbps', 'আবু বকর আশ-শাতিরি', 'Abu Bakr Ash-Shatri', 'أبو بكر الشاطري'],
    ['juhany', 'Abdullaah_3awwaad_Al-Juhaynee_128kbps', 'আব্দুল্লাহ আওয়াদ আল-জুহানি', 'Abdullah Al-Juhany', 'عبد الله عواد الجهني'],
    ['budair', 'Salah_Al_Budair_128kbps', 'সালাহ আল-বুদাইর', 'Salah Al-Budair', 'صلاح البدير'],
    ['qasim', 'Muhsin_Al_Qasim_192kbps', 'আব্দুল মুহসিন আল-কাসিম', 'Abdul Muhsin Al-Qasim', 'عبد المحسن القاسم'],
    ['jaber', 'Ali_Jaber_64kbps', 'আলী জাবির', 'Ali Jaber', 'علي جابر'],
    ['rifai', 'Hani_Rifai_64kbps', 'হানি আর-রিফাই', 'Hani Ar-Rifai', 'هاني الرفاعي'],
    ['matroud', 'Abdullah_Matroud_128kbps', 'আব্দুল্লাহ আল-মাতরুদ', 'Abdullah Al-Matroud', 'عبد الله المطرود'],
    ['abbad', 'Fares_Abbad_64kbps', 'ফারিস আব্বাদ', 'Fares Abbad', 'فارس عباد'],
    ['bukhatir', 'Salaah_AbdulRahman_Bukhatir_128kbps', 'সালাহ বুখাতির', 'Salah Bukhatir', 'صلاح بو خاطر'],
    ['qahtani', 'Khaalid_Abdullaah_al-Qahtaanee_192kbps', 'খালিদ আল-কাহতানি', 'Khalid Al-Qahtani', 'خالد القحطاني']]],
  ['tiG3', [ // তাজবিদ সহ টেনে পড়া
    ['basitm', 'Abdul_Basit_Mujawwad_128kbps', 'আব্দুল বাসিত (মুজাওয়াদ)', 'Abdul Basit (Mujawwad)', 'عبد الباسط (مجود)'],
    ['minshawim', 'Minshawy_Mujawwad_64kbps', 'আল-মিনশাবি (মুজাওয়াদ)', 'Al-Minshawi (Mujawwad)', 'المنشاوي (مجود)'],
    ['husarym', 'Husary_128kbps_Mujawwad', 'আল-হুসারি (মুজাওয়াদ)', 'Al-Husary (Mujawwad)', 'الحصري (مجود)'],
    ['tablawi', 'Mohammad_al_Tablaway_128kbps', 'মুহাম্মাদ আত-তাবলাবি', 'Mohammad At-Tablawi', 'محمد الطبلاوي'],
    ['banna', 'mahmoud_ali_al_banna_32kbps', 'মাহমুদ আলী আল-বান্না', 'Mahmoud Ali Al-Banna', 'محمود علي البنا']]],
  ['tiG4', [
    ['jibreel', 'Muhammad_Jibreel_128kbps', 'মুহাম্মাদ জিবরিল', 'Muhammad Jibreel', 'محمد جبريل'],
    ['tunaiji', 'khalefa_al_tunaiji_64kbps', 'খলিফা আত-তুনাইজি', 'Khalifa At-Tunaiji', 'خليفة الطنيجي'],
    ['alaqimy', 'Akram_AlAlaqimy_128kbps', 'আকরাম আল-আলাকিমি', 'Akram Al-Alaqimy', 'أكرم العلاقمي'],
    ['suesy', 'Ali_Hajjaj_AlSuesy_128kbps', 'আলী হাজ্জাজ আস-সুওয়াইসি', 'Ali Hajjaj As-Suesy', 'علي حجاج السويسي'],
    ['abdulkareem', 'Muhammad_AbdulKareem_128kbps', 'মুহাম্মাদ আব্দুল কারিম', 'Muhammad Abdulkareem', 'محمد عبد الكريم'],
    ['neana', 'Ahmed_Neana_128kbps', 'আহমাদ নাইনা', 'Ahmed Neana', 'أحمد نعينع'],
    ['salamah', 'Yaser_Salamah_128kbps', 'ইয়াসির সালামাহ', 'Yaser Salamah', 'ياسر سلامة'],
    ['yassin', 'Sahl_Yassin_128kbps', 'সাহল ইয়াসিন', 'Sahl Yassin', 'سهل ياسين'],
    ['alili', 'aziz_alili_128kbps', 'আজিজ আলিলি', 'Aziz Alili', 'عزيز عليلي'],
    ['mansoori', 'Karim_Mansoori_40kbps', 'কারিম মানসুরি', 'Karim Mansoori', 'كريم منصوري'],
    ['parhizgar', 'Parhizgar_48kbps', 'শাহরিয়ার পারহিজগার', 'Shahriar Parhizgar', 'شهریار پرهیزگار']]],
];
export const QARI = GROUPS.flatMap(g => g[1]);
export const FOLDER = Object.fromEntries(QARI.map(q => [q[0], q[1]]));
// যাঁদের তিলাওয়াতে প্রতি শব্দের সময় মাপা আছে (data/make-segments.py)
export const TIMED = ['muallim', 'husary', 'minshawi', 'afasy', 'sudais', 'shuraym', 'basit', 'shatri', 'rifai', 'basitm', 'minshawim', 'tablawi'];
// সূরার শুরুর বিসমিল্লাহ (১:১-এর ফাইল)। HAS: যে সূরার প্রথম আয়াতের ফাইলেই বিসমিল্লাহ পড়া আছে, সেখানে আলাদা করে বাজে না।
// FROM: ১:১-এর ফাইলের শুরুতে আউযুবিল্লাহ বা লম্বা নীরবতা থাকলে কত সেকেন্ড থেকে বিসমিল্লাহ। দুটোই সব ফাইল লেখায় তুলে মেলানো (২০২৬-১২)।
const most = (...no) => Array.from({ length: 113 }, (_, i) => i + 2).filter(s => !no.includes(s));
export const HAS = { abdulkareem: most(), banna: most(108), parhizgar: most(39, 51, 53, 55, 57, 61, 63, 80, 109, 113) };
export const FROM = { basfar: 7.35, jaber: 7.15, mansoori: 11.1, parhizgar: 5.3, banna: 5.3, husarym: 3.85, minshawim: 4.1 };
