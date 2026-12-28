// অ্যাডমিন দল: প্রধান (ADMIN_EMAIL) সবকিছু, পূর্ণ (full) সব কিন্তু দল নয়, সহকারী (help) শুধু পেমেন্ট মেলানো ও অভিযোগ।
// প্রতিটি অনুরোধেই ডাটাবেস দেখা হয়, তাই কাউকে বাদ দিলে সেই মুহূর্তেই ক্ষমতা যায়
import { Bad, text } from './util.js';
import { notice } from './mail.js';
const RANK = { help: 1, full: 2, chief: 3 }, chief = env => (env.ADMIN_EMAIL || '').toLowerCase();
export async function roleOf(env, u) {
  if (!u?.email_ok || !u.email) return ''; if (chief(env) && u.email === chief(env)) return 'chief';
  return (await env.DB.prepare('SELECT role FROM admins WHERE email=?').bind(u.email).first())?.role || '';
}
// need না দিলে full: নতুন কোনো দরজায় লিখতে ভুলে গেলেও সহকারী ঢুকতে পারে না
export async function gate(env, u, need = 'full') { const r = await roleOf(env, u); if (!r || RANK[r] < RANK[need]) throw new Bad('none', 404); return { ...u, role: r }; }
export const logged = (env, a, what, about = '') => env.DB.prepare('INSERT INTO admlog (who,what,about,at) VALUES (?,?,?,?)').bind(a.email, what, String(about).slice(0, 300), Date.now()).run();
export async function tell(env, sub, body) { const l = (await env.DB.prepare('SELECT email FROM admins WHERE mail=1').all()).results.map(x => x.email); for (const to of new Set([env.ADMIN_EMAIL, ...l])) await notice(env, to, sub, body).catch(e => console.error('mail', e.code || e.message)); }
// প্রধান ছাড়া কেউ অন্য অ্যাডমিনের অ্যাকাউন্টে হাত দিতে পারেন না
export async function shield(env, a, id) { if (a.role === 'chief') return; const u = await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(id).first(); if (u && u.id !== a.id && await roleOf(env, { ...u, email_ok: 1 })) throw new Bad('team', 403); }
export const routes = gateOf => ({
  async 'GET admin/team'(env, req) {
    await gateOf(env, req, 'chief'); const [l, g] = await env.DB.batch([env.DB.prepare('SELECT a.*, u.username, u.name, u.email_ok, u.seen FROM admins a LEFT JOIN users u ON u.email=a.email ORDER BY a.at'), env.DB.prepare('SELECT * FROM admlog ORDER BY n DESC LIMIT 100')]); return { chief: chief(env), list: l.results, log: g.results };
  },
  async 'POST admin/team'(env, req, b, ctx) {
    const a = await gateOf(env, req, 'chief'), email = text(b.email, 200, 5).toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !['full', 'help'].includes(b.role) || typeof b.mail !== 'boolean' || email === chief(env)) throw new Bad('input');
    const had = await env.DB.prepare('SELECT role FROM admins WHERE email=?').bind(email).first(); if (!had && (await env.DB.prepare('SELECT COUNT(*) AS n FROM admins').first()).n >= 20) throw new Bad('input');
    await env.DB.prepare('INSERT INTO admins (email,role,mail,at) VALUES (?1,?2,?3,?4) ON CONFLICT(email) DO UPDATE SET role=?2, mail=?3').bind(email, b.role, b.mail ? 1 : 0, Date.now()).run();
    if (had?.role !== b.role) { await logged(env, a, 'team', `${email} ${b.role}`); ctx.waitUntil(notice(env, env.ADMIN_EMAIL, 'ইলম দফতর: অ্যাডমিন দলে বদল', `${email} এখন ${b.role === 'full' ? 'পূর্ণ অ্যাডমিন' : 'সহকারী'}।\n\nআপনি এটি না করে থাকলে এখনই পাসওয়ার্ড বদলান এবং অ্যাডমিন পাতা থেকে তাঁকে বাদ দিন।`).catch(e => console.error('mail', e.code || e.message))); }
    return {};
  },
  async 'POST admin/team/del'(env, req, b) { const a = await gateOf(env, req, 'chief'), email = text(b.email, 200, 5).toLowerCase(); if (!(await env.DB.prepare('DELETE FROM admins WHERE email=?').bind(email).run()).meta.changes) throw new Bad('none', 404); await logged(env, a, 'teamoff', email); return {}; },
});
