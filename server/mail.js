// ইমেইল পাঠানো: অন্য সেবায় যেতে হলে শুধু deliver() বদলাতে হবে
const T = {
  bn: { app: 'ইলম দফতর', verify: 'ইমেইল যাচাইয়ের কোড', reset: 'পাসওয়ার্ড বদলানোর কোড', life: 'কোডটির মেয়াদ ১০ মিনিট। আপনি না চেয়ে থাকলে এই মেইলটি উপেক্ষা করুন, আর কোডটি কাউকে দেবেন না।' },
  en: { app: 'Ilm Daftar', verify: 'Your email code', reset: 'Your password reset code', life: 'The code works for 10 minutes. If you did not ask for it, ignore this email. Never share the code.' },
  ar: { app: 'دفتر العلم', verify: 'رمز تأكيد البريد', reset: 'رمز تغيير كلمة المرور', life: 'الرمز صالح لمدة ١٠ دقائق. إن لم تطلبه فتجاهل الرسالة، ولا تشارك الرمز مع أحد.' },
};
export async function deliver(env, { to, subject, text, html }) {
  if (env.MAIL_LOG) { await env.DB.prepare("INSERT OR REPLACE INTO settings (k,v) VALUES (?,?)").bind('mail:' + to, JSON.stringify({ subject, text })).run(); return; } // শুধু পরীক্ষার সময়
  await env.EMAIL.send({ from: { email: env.MAIL_FROM, name: 'Ilm Daftar' }, to, subject, text, html });
}
export function sendCode(env, to, purpose, code, lang) {
  const t = T[lang] || T.bn, rtl = lang === 'ar';
  return deliver(env, { to, subject: `${code} · ${t.app}: ${t[purpose]}`, text: `${t[purpose]}: ${code}\n\n${t.life}`,
    html: `<div dir="${rtl ? 'rtl' : 'ltr'}" style="font:16px/1.6 sans-serif;color:#171a24;max-width:440px"><p>${t[purpose]}</p><p dir="ltr" style="font:700 32px/1.4 monospace;letter-spacing:6px;color:#2b3c9e;margin:16px 0;text-align:${rtl ? 'right' : 'left'}">${code}</p><p style="color:#5d6270">${t.life}</p></div>` });
}
export const notice = (env, to, subject, text) => deliver(env, { to, subject, text, html: `<p style="font:16px/1.6 sans-serif;white-space:pre-line">${text.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])}</p>` });
