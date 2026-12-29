// notes.ilmchat.com/zikr: শুধু যিক্‌র, পুরো অ্যাপ নামে না
import * as Z from './zikr.js';
document.getElementById('seo')?.remove(); Z.open({ solo: true, go: Z.target() });
if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker?.register('/zikr-sw.js', { scope: '/zikr' }).catch(() => {});
