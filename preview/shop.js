/* BG04 preview: product grid, customer reviews and small checkout settings. Loaded on every preview page before product.js and main.js.
   BG04_PAGES (slug -> page) is written into the page by tools/build.py; products, prices, stock and reviews are the live data. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const PR = window.BG_PRODUCTS || {}, PG = window.BG04_PAGES || {}, BG = window.BG || {};
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => '৳' + Number(n).toLocaleString('en-US');
  const slugs = Object.keys(PR).filter(s => PG[s]);
  const soldOut = p => (p.sizes || []).every(n => (p.out || []).map(Number).includes(+n));
  const card = (s, eu) => {
    const p = PR[s], z = p.sizes || [], off = p.listPrice > p.price;
    return `<a class="card${p.images.length > 1 && p.images[0] === p.img ? ' photo' : ''}" href="${PG[s]}${eu ? '?eu=' + eu : ''}"><img src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy" width="400" height="400"><b>${esc(p.name)}</b><span class="c-p">${fmt(p.price)}${off ? ` <s>${fmt(p.listPrice)}</s>` : ''}</span><small>${soldOut(p) ? 'Sold out' : z.length ? 'EU ' + z[0] + '–' + z[z.length - 1] : ''}</small></a>`;
  };
  /* styles that have a size in stock; used by the size finder on the product pages */
  window.BG04 = { cardsFor: (eu, not) => slugs.filter(s => s !== not && (PR[s].sizes || []).map(Number).includes(eu) && !(PR[s].out || []).map(Number).includes(eu)).map(s => card(s, eu)).join('') };
  $$('[data-grid]').forEach(g => { g.innerHTML = slugs.filter(s => s !== g.dataset.grid).map(s => card(s)).join(''); });
  $$('[data-price]').forEach(e => { const p = PR[e.dataset.price]; if (p) e.textContent = fmt(p.price); });

  /* reviews written by customers and entered in Admin → Reviews; the block stays hidden when there are none */
  const RV = Array.isArray(window.BG_REVIEWS) ? window.BG_REVIEWS : [], up = u => /^(https?:|\/|data:)/.test(u) ? u : '../' + u;
  const box = $('#pvReviews');
  if (box && RV.length) {
    $('#pvRvN').textContent = BG.REVIEWS_LABEL || ''; $('#pvRvN').hidden = !BG.REVIEWS_LABEL;
    $('#pvRvT').innerHTML = RV.map(r => `<figure>${+r.rating > 0 ? `<span class="stars" aria-label="${+r.rating} out of 5">${'★'.repeat(+r.rating)}</span>` : ''}${r.img ? `<img src="${esc(up(r.img))}" alt="Review by ${esc(r.name)}" loading="lazy">` : ''}${r.text ? `<blockquote>${esc(r.text)}</blockquote>` : ''}<figcaption>${esc(r.name)}${r.city ? ', ' + esc(r.city) : ''}</figcaption></figure>`).join('');
    box.hidden = false;
  }

  /* checkout: main.js folds the order summary on phones; here it starts open */
  const sum = $('#sumD'); if (sum) addEventListener('DOMContentLoaded', () => { sum.open = true; });
})();
