// গোপন নোট: এলোমেলো মূল চাবি (AES-256-GCM), যা পাসওয়ার্ড ও রিকভারি কোড দুটো দিয়েই আলাদাভাবে মোড়ানো।
const te = new TextEncoder(), td = new TextDecoder(), S = crypto.subtle;
const ITER = 600000;
export const b64 = u => { u = new Uint8Array(u); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
export const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const rnd = n => crypto.getRandomValues(new Uint8Array(n));

const derive = async (secret, salt, iter = ITER) => S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter },
  await S.importKey('raw', te.encode(secret), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
async function seal(key, bytes) { const iv = rnd(12); return { iv: b64(iv), ct: b64(await S.encrypt({ name: 'AES-GCM', iv }, key, bytes)) }; }
const unseal = (key, e) => S.decrypt({ name: 'AES-GCM', iv: unb64(e.iv) }, key, unb64(e.ct));

const ABC = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';
export function newCode() { // ~১১৭ বিট; পড়তে ভুল হয় এমন অক্ষর বাদ
  let s = ''; while (s.length < 24) { const b = rnd(1)[0]; if (b < 240) s += ABC[b % 30]; }
  return s.match(/.{4}/g).join('-');
}
export const cleanCode = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
const wrap = async (raw, secret) => { const salt = rnd(16); return { salt: b64(salt), iter: ITER, ...await seal(await derive(secret, salt), raw) }; };
const unwrap = async (w, secret) => new Uint8Array(await unseal(await derive(secret, unb64(w.salt), w.iter), w));
const master = raw => S.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);

export async function createVault(password) {
  const raw = rnd(32), code = newCode();
  const vault = { id: crypto.randomUUID(), pw: await wrap(raw, password), rc: await wrap(raw, cleanCode(code)) };
  return { vault, code, key: await master(raw) };
}
export async function openVault(vault, password) { try { return await master(await unwrap(vault.pw, password)); } catch { return null; } }
export async function resetVault(vault, code, password) {
  let raw; try { raw = await unwrap(vault.rc, cleanCode(code)); } catch { return null; }
  return { vault: { ...vault, pw: await wrap(raw, password) }, key: await master(raw) };
}
export const encrypt = (key, obj) => seal(key, te.encode(JSON.stringify(obj)));
export const decrypt = async (key, e) => JSON.parse(td.decode(await unseal(key, e)));

// অ্যাপ লকের পিন: শুধু যাচাইয়ের ছাপ রাখা হয়, পিন নিজে নয়
export async function hashPin(pin, salt = b64(rnd(16))) {
  const bits = await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(salt), iterations: ITER }, await S.importKey('raw', te.encode(pin), 'PBKDF2', false, ['deriveBits']), 256);
  return { salt, hash: b64(bits) };
}
