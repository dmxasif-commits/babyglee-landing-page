/* BG04 preview only. Runs after assets/config.js and assets/products.js (live prices, sizes and stock) and before assets/main.js.
   Orders, saved leads and tracking are switched off here, and the preview keeps its own cart: nothing reaches the live shop. */
(() => {
  'use strict';
  window.BG = Object.assign(window.BG || {}, { ORDER_ENDPOINT: '', LEAD_ENDPOINT: '', GTM_ID: '', GTM_SRC: '' });
  /* the browser storage is shared with the live shop (same domain), so every key gets a prefix */
  ['getItem', 'setItem', 'removeItem'].forEach(m => { const f = Storage.prototype[m]; Storage.prototype[m] = function (k, ...a) { return f.call(this, 'bg04_' + k, ...a); }; });
  /* photo paths in the product data are relative to the shop's root */
  const up = u => /^(https?:|\/|data:)/.test(u || '') ? u : '../' + u;
  Object.values(window.BG_PRODUCTS || {}).forEach(p => { p.img = up(p.img); p.images = (p.images && p.images.length ? p.images : [p.img]).map(u => u.startsWith('../') ? u : up(u)); });
  /* styles with a single photo in the product data get the preview's own photo set; the cut-out (p.img) stays for the cards and the bag */
  Object.entries(window.BG04_PHOTOS || {}).forEach(([s, a]) => { const p = (window.BG_PRODUCTS || {})[s]; if (p && p.images.length < 2) p.images = a; });
})();
