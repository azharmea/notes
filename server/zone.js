// পাঠকের দেশের সময়: আগে নিজের বাছাই (?tz= বা কুকি), নইলে যে দেশ থেকে খুলেছেন (Cloudflare জানায়), নইলে সৌদি আরব
const LIST = [['SA', 'Asia/Riyadh'], ['BD', 'Asia/Dhaka'], ['IN', 'Asia/Kolkata'], ['PK', 'Asia/Karachi'], ['AE', 'Asia/Dubai'], ['QA', 'Asia/Qatar'], ['KW', 'Asia/Kuwait'], ['OM', 'Asia/Muscat'], ['BH', 'Asia/Bahrain'], ['JO', 'Asia/Amman'], ['EG', 'Africa/Cairo'], ['TR', 'Europe/Istanbul'], ['MY', 'Asia/Kuala_Lumpur'], ['SG', 'Asia/Singapore'], ['MV', 'Indian/Maldives'], ['KR', 'Asia/Seoul'], ['JP', 'Asia/Tokyo'], ['GB', 'Europe/London'], ['IT', 'Europe/Rome'], ['FR', 'Europe/Paris'], ['DE', 'Europe/Berlin'], ['ES', 'Europe/Madrid'], ['PT', 'Europe/Lisbon'], ['ZA', 'Africa/Johannesburg'], ['US', 'America/New_York', 'New York'], ['US', 'America/Chicago', 'Chicago'], ['US', 'America/Los_Angeles', 'Los Angeles'], ['CA', 'America/Toronto', 'Toronto'], ['AU', 'Australia/Sydney', 'Sydney']];
const valid = z => { if (!z || !/^[\w+/-]{3,40}$/.test(z)) return ''; try { return new Intl.DateTimeFormat('en', { timeZone: z }).resolvedOptions().timeZone ? z : ''; } catch { return ''; } };
export function zoneOf(req) {
  const asked = LIST.find(x => x[1] === new URL(req.url).searchParams.get('tz')), kept = LIST.find(x => x[1] === /(?:^|;\s*)tz=([\w+%/-]+)/.exec(req.headers.get('cookie') || '')?.[1].replace(/%2F/gi, '/'));
  if (asked || kept) return { tz: (asked || kept)[1], land: (asked || kept)[0], city: (asked || kept)[2], save: !!asked };
  const z = valid(req.headers.get('x-tz')), c = req.headers.get('x-land') || '', hit = LIST.find(x => x[1] === z) || !z && LIST.find(x => x[0] === c); if (hit) return { tz: hit[1], land: hit[0], city: hit[2] };
  return z ? { tz: z, land: /^[A-Z]{2}$/.test(c) ? c : '', city: z.split('/').pop().replace(/_/g, ' ') } : { tz: 'Asia/Riyadh', land: 'SA' };
}
export const landName = (lang, z) => { let n = ''; try { n = z.land ? new Intl.DisplayNames(lang, { type: 'region' }).of(z.land) : ''; } catch {} return [n, z.city].filter(Boolean).join(', ') || z.tz; };
export const lands = lang => LIST.map(([land, tz, city]) => ({ tz, name: landName(lang, { land, tz, city }) }));
export const keepZone = z => `tz=${z.tz}; Path=/k; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax`;
