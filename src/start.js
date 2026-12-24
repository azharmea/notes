// পাহারাদার: অ্যাপের কোনো ফাইল না এলে শুরুর লোগোতে আটকে না থেকে নিজেই ঠিক হয়।
// প্রথমবার শুধু আবার খোলে; তাতেও না হলে জমানো অ্যাপ-ফাইল মুছে নতুন করে আনে। নোট থাকে IndexedDB-তে, সেখানে হাত পড়ে না।
(function () {
  var done = false;
  function stuck() { return !!document.querySelector('#app .splash') && !document.querySelector('dialog'); } // পিনের ঘর খোলা থাকলে আটকে নেই
  async function heal() {
    if (done || !stuck() || navigator.onLine === false) return; done = true;
    var n = 0; try { n = +sessionStorage.getItem('ilm-stuck') || 0; sessionStorage.setItem('ilm-stuck', n + 1); } catch (e) { return; }
    if (n > 2) return;
    if (n > 0) try {
      var r = await navigator.serviceWorker.getRegistrations(); for (var x of r) await x.unregister();
      for (var k of await caches.keys()) if (k.indexOf('qalam-') === 0) await caches.delete(k);
    } catch (e) {}
    location.reload();
  }
  addEventListener('error', function (e) { if (e.target && e.target.tagName === 'SCRIPT') setTimeout(heal, 1200); }, true);
  setTimeout(heal, 25000);
})();
