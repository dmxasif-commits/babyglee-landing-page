/* BG04 preview: one product page for any product, chosen by <main data-slug>. Prices, sizes, stock and photos come from the live product data.
   The cart is written in the shop's own format ([{slug,size,qty}] under bg_cart), so checkout.html is the shop's normal checkout. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = $('#pdp'), slug = root.dataset.slug, p = (window.BG_PRODUCTS || {})[slug], BG = window.BG, MAX = 10;
  const fmt = n => '৳' + Number(n).toLocaleString('en-US');
  if (!p) { root.hidden = true; $('#buyBar').hidden = true; $('#gone').hidden = false; return; }
  const sizes = (p.sizes || []).map(Number), out = (p.out || []).map(Number), low = p.low || {}, sold = sizes.every(n => out.includes(n));
  let size = 0, want = '';

  /* ---------- cart ---------- */
  const load = () => { try { const c = JSON.parse(localStorage.getItem('bg_cart') || '[]'); return Array.isArray(c) ? c : []; } catch (e) { return []; } };
  const save = c => { try { localStorage.setItem('bg_cart', JSON.stringify(c)); } catch (e) {} };
  const count = () => { const n = load().reduce((a, i) => a + i.qty, 0); $$('.js-cart-count').forEach(e => { e.textContent = n; e.classList.toggle('on', n > 0); }); return n; };

  /* ---------- texts from the live data ---------- */
  $('#pName').textContent = p.name;
  $('#pPrice').textContent = fmt(p.price);
  if (p.listPrice > p.price) { $('#pList').textContent = fmt(p.listPrice); $('#pList').hidden = false; $('#pOff').textContent = 'Save ' + Math.round((p.listPrice - p.price) / p.listPrice * 100) + '%'; $('#pOff').hidden = false; }
  $('#pTag').textContent = p.tag || ''; $('#pTag').hidden = !p.tag;
  $('#pRange').textContent = sizes.length ? 'EU ' + sizes[0] + '–' + sizes[sizes.length - 1] : '';
  $$('.js-dhaka').forEach(e => { e.textContent = fmt(BG.DELIVERY.dhaka); }); $$('.js-outside').forEach(e => { e.textContent = fmt(BG.DELIVERY.outside); });
  $('#buyNow').textContent = sold ? 'Sold out' : 'Buy now · ' + fmt(p.price);
  if (sold) { $('#buyNow').disabled = $('#addBag').disabled = $('#pick').disabled = true; }

  /* ---------- photos: swipe, arrows, dots ---------- */
  const track = $('#gTrack'), dots = $('#gDots');
  p.images.forEach((u, i) => {
    const im = new Image(); im.alt = p.name + ', photo ' + (i + 1); im.draggable = false; im.width = 1200; im.height = 900; if (i) im.loading = 'lazy'; im.src = u; track.append(im);
    dots.append(document.createElement('i'));
  });
  const sync = () => { const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i)); $('#gPrev').hidden = i <= 0; $('#gNext').hidden = i >= p.images.length - 1; };
  const step = d => track.scrollBy({ left: d * track.clientWidth, behavior: 'smooth' });
  $('#gPrev').onclick = () => step(-1); $('#gNext').onclick = () => step(1);
  track.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true }); sync(); dots.hidden = p.images.length < 2; if (p.images.length < 2) $('.g').classList.add('solo'); else if (slug !== 'macaw-series') $('.g').classList.add('light');   // single photos are cut-outs on a clear background: show the whole shoe

  /* ---------- sheets (main.js closes them: [data-close]) ---------- */
  let back = null;
  const open = el => { back = document.activeElement; el.hidden = false; document.body.classList.add('lock'); requestAnimationFrame(() => { el.classList.add('on'); $('.icon-btn', el).focus({ preventScroll: true }); }); };
  const close = el => { if (!el.hidden) $('[data-close]', el).click(); };
  const pick = $('#pvPick'), added = $('#pvAdded');
  document.addEventListener('keydown', e => { if (e.key === 'Escape') [pick, added].forEach(close); });
  [pick, added].forEach(el => el.addEventListener('click', e => { if (e.target.closest('[data-close]') && back) { back.focus({ preventScroll: true }); back = null; } }));

  /* ---------- size ---------- */
  $('#pvGrid').innerHTML = sizes.map(n => `<button type="button" class="pk-chip${low[n] ? ' low' : ''}${out.includes(n) ? ' out' : ''}" data-eu="${n}"${out.includes(n) ? ' disabled' : ''}>${n}${out.includes(n) ? '<small>sold out</small>' : ''}</button>`).join('');
  const openPick = w => { want = w; open(pick); };
  const choose = eu => {
    if (!sizes.includes(eu) || out.includes(eu)) { $('#pMsg').textContent = `EU ${eu} is not available in this style. Message us on WhatsApp and we will help.`; return; }
    size = eu; $('#pMsg').textContent = '';
    $('#pickT').textContent = 'Size: EU ' + eu; $('#pickS').textContent = 'Change'; $('#pick').classList.add('has');
    $$('.pk-chip', pick).forEach(b => b.classList.toggle('on', +b.dataset.eu === eu));
    const w = want; want = ''; close(pick);
    if (w) act(w);   // the customer already tapped "Buy now" or "Add to bag": carry on without a second tap
  };
  $('#pick').onclick = () => openPick('');
  $('#pvGrid').addEventListener('click', e => { const b = e.target.closest('.pk-chip'); if (b && !b.disabled) choose(+b.dataset.eu); });
  $$('[data-open-size]').forEach(b => { b.sizeTarget = choose; });
  /* size finder: main.js suggests a size from the whole chart; on a product page only a size this style has can be selected, otherwise other styles are offered */
  const inp = $('#szCm'), wide = $('#szWide'), use = $('#szUse'), alt = document.createElement('div'); alt.className = 'sz-alt'; alt.hidden = true; use.after(alt);
  $$('#sizeModal tr[data-eu]').forEach(r => { if (!sizes.includes(+r.dataset.eu)) r.classList.add('na'); });
  const fit = () => {
    const m = /\d+/.exec($('#szOut').textContent), eu = m ? +m[0] : 0, ok = sizes.includes(eu) && !out.includes(eu);
    alt.hidden = !eu || ok; if (!eu || ok) return;
    use.hidden = true;
    const cards = window.BG04.cardsFor(eu, slug), what = sizes.includes(eu) ? `EU ${eu} is sold out in ${p.name}.` : `${p.name} comes in EU ${sizes[0]}–${sizes[sizes.length - 1]}, so it will not fit this foot length.`;
    const t = document.createElement('p'); t.textContent = what + (cards ? ` These styles have EU ${eu}:` : ' Message us on WhatsApp and we will help.');
    alt.innerHTML = cards ? `<div class="grid">${cards}</div>` : ''; alt.prepend(t);
  };
  const later = () => setTimeout(fit, 0);   // after main.js has worked out the size
  inp.addEventListener('input', later); wide.addEventListener('change', later);
  document.addEventListener('click', e => { if (e.target.closest('[data-open-size]')) later(); });
  $('#pvFind').addEventListener('click', () => { const w = want; close(pick); want = w; });
  $('#guide').addEventListener('click', () => { want = ''; });

  /* ---------- buy ---------- */
  function act(kind) {
    if (!size) return openPick(kind);
    const c = load(), line = c.find(i => i.slug === slug && +i.size === size);
    if (kind === 'buy') {   // coming back from checkout and tapping "Buy now" again must not double the order
      if (!line) { c.push({ slug, size, qty: 1 }); save(c); }
      location.href = 'checkout.html'; return;
    }
    if (line && line.qty >= MAX) { $('#pMsg').textContent = `You already have the maximum of ${MAX} pairs in EU ${size}.`; return; }
    if (line) line.qty++; else c.push({ slug, size, qty: 1 });
    save(c); const n = count();
    $('#avImg').src = p.images[0]; $('#avName').textContent = p.name; $('#avMeta').textContent = `EU ${size} · ${fmt(p.price)}`; $('#avCount').textContent = `Your bag: ${n} ${n === 1 ? 'pair' : 'pairs'}`;
    open(added);
  }
  $('#buyNow').onclick = () => act('buy'); $('#addBag').onclick = () => act('add');
  addEventListener('pageshow', count); count();
  const asked = +new URLSearchParams(location.search).get('eu'); if (asked && sizes.includes(asked) && !out.includes(asked)) choose(asked);   // coming from another style's size finder
})();
