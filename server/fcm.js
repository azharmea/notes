// Google-এর ডাক (FCM HTTP v1): Android অ্যাপ বন্ধ থাকলেও সঙ্গে সঙ্গে পৌঁছায়। চাবি শুধু Worker-এর Secret FIREBASE_KEY-তে; না থাকলে সব চুপচাপ বাদ যায়
const b64 = b => Buffer.from(b).toString('base64url'); let had = { id: '', token: '', until: 0 };
export function account(env) { try { const k = JSON.parse(env.FIREBASE_KEY); return k.type === 'service_account' && k.project_id && k.client_email && k.private_key ? k : null; } catch { return null; } }
export async function access(env) {
  const k = account(env); if (!k) return null; if (had.id === k.private_key_id && had.until > Date.now()) return { token: had.token, project: k.project_id };
  const der = Buffer.from(k.private_key.replace(/-----[^-]+-----|\s/g, ''), 'base64'), key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']), now = Math.floor(Date.now() / 1000), aud = 'https://oauth2.googleapis.com/token';
  const s = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64(JSON.stringify({ iss: k.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud, iat: now, exp: now + 3600 }));
  const r = await fetch(env.FCM_AUTH || aud, { method: 'POST', signal: AbortSignal.timeout(15000), headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: s + '.' + b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, Buffer.from(s))) }) });
  if (!r.ok) throw new Error('fcm auth ' + r.status); const j = await r.json(); had = { id: k.private_key_id, token: j.access_token, until: Date.now() + Math.min(j.expires_in || 3600, 3600) * 1000 - 3e5 }; return { token: had.token, project: k.project_id };
}
// 'ok' গেছে, 'dead' ফোনটি আর নেই (ঠিকানা মুছতে হবে), 'no' এবার হয়নি
export async function send(env, to, data, o = {}) {
  const a = await access(env); if (!a) return 'no';
  const body = JSON.stringify({ ...(o.dry && { validate_only: true }), message: { ...to, data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])), android: { priority: o.quiet ? 'NORMAL' : 'HIGH', ttl: '259200s' } } });
  for (let i = 0; i < 2; i++) {
    const r = await fetch(`${env.FCM_URL || 'https://fcm.googleapis.com'}/v1/projects/${a.project}/messages:send`, { method: 'POST', signal: AbortSignal.timeout(15000), headers: { authorization: 'Bearer ' + a.token, 'content-type': 'application/json' }, body });
    if (r.ok) { await r.body?.cancel(); return 'ok'; } const t = await r.text(); if (/UNREGISTERED|SENDER_ID_MISMATCH/.test(t)) return 'dead'; if (r.status !== 429 && r.status < 500) { console.error('fcm', r.status, t.slice(0, 200)); return 'no'; } if (!i) await new Promise(k => setTimeout(k, 1200));
  }
  return 'no';
}
