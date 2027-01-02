(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const BG = window.BG || {}, PR = window.BG_PRODUCTS || {}, RV = Array.isArray(window.BG_REVIEWS) ? window.BG_REVIEWS : [];
const noop = () => {};
const T = window.BGT || { ecom: noop, push: noop, item: () => null, sum: () => 0, pageData: noop, customerData: () => Promise.resolve({}), ids: () => ({}), eventId: () => String(Date.now()), attribution: () => ({}), uid: () => '' };
const fmt = n => '৳' + Number(n).toLocaleString('en-US');
const page = document.body.dataset.page;
const PAGE_TYPES = { landing: 'landing', product: 'product', checkout: 'checkout', thanks: 'thank_you' };
T.pageData(PAGE_TYPES[page] || 'info', 'landing');

/* ---------- catalogue helpers (live data from the admin panel when the backend is on) ---------- */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const priceOf = s => (PR[s] && PR[s].price) || BG.PRICE;
const listOf = s => (PR[s] && PR[s].listPrice) || BG.LIST_PRICE || priceOf(s);
const sizesOf = s => (PR[s] && PR[s].sizes && PR[s].sizes.length) ? PR[s].sizes.map(Number) : null;
const outOf = s => (PR[s] && PR[s].out) ? PR[s].out.map(Number) : [];
const soldOut = s => { const a = sizesOf(s), o = outOf(s); return !!a && a.every(n => o.includes(n)); };
/* ---------- scroll reveal ---------- */
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
  $$('.sec-head,.pcard,.feat,.checks li,.faq details,.cc').forEach(el => { el.classList.add('rv'); io.observe(el); });
}

/* ---------- size finder ---------- */
const CHART = [[21, 13.5, '12–18M'], [22, 14.0, '18–24M'], [23, 14.5, '2Y'], [24, 15.0, '2.5Y'], [25, 15.5, '3Y'], [26, 16.0, '3.5Y'], [27, 16.5, '4Y'], [28, 17.0, '4.5Y'],
  [29, 17.5, '5Y'], [30, 18.0, '5.5Y'], [31, 18.6, '6Y'], [32, 19.2, '6.5Y'], [33, 19.7, '7Y'], [34, 20.4, '8Y'], [35, 21.2, '9Y'], [36, 22.0, '10–12Y']];  // insole cm; insole = foot + 1 cm
/* Size for a foot length: the smallest EU size whose insole is at least foot + 1 cm; one size up for wide feet or thick socks. */
/* Returns { eu, age } or { eu: null, over: 'high' | 'low' } when the foot is outside what the chart supports (never a made-up size). */
function sizeFor(foot, wide) {
  const need = foot + 1, last = CHART.length - 1;
  if (need > CHART[last][1] + 0.001) return { eu: null, over: 'high' };
  if (foot < CHART[0][1] - 1.5 - 0.001) return { eu: null, over: 'low' };
  let i = CHART.findIndex(r => r[1] >= need - 0.001);
  if (wide) { if (i >= last) return { eu: null, over: 'high', wide: true }; i++; }
  return { eu: CHART[i][0], age: CHART[i][2] };
}
/* Binds one finder block (ids start with prefix p); onChange(eu or null) lets the size sheet offer "Select EU xx". */
function bindFinder(p, onChange) {
  const inp = $('#' + p + 'Cm'); if (!inp) return;
  const wide = $('#' + p + 'Wide'), out = $('#' + p + 'Out'), age = $('#' + p + 'Age'), note = $('#' + p + 'Note');
  const scope = inp.closest('.sheet') || inp.closest('.size-box') || document, base = note.textContent;
  const calc = () => {
    const v = parseFloat(String(inp.value).replace(',', '.'));
    $$('tr[data-eu]', scope).forEach(r => r.classList.toggle('hl', false));
    if (!(v >= 8 && v <= 25)) { out.textContent = 'EU —'; age.textContent = inp.value ? 'Enter 8 to 25 cm' : 'Enter a length'; note.textContent = base; if (onChange) onChange(null); return; }
    const r = sizeFor(v, wide.checked);
    if (!r.eu) {
      out.textContent = 'EU —'; age.textContent = 'No matching size';
      note.textContent = r.over === 'low' ? 'This is smaller than our smallest size (EU 21). Please message us and we will help.'
        : r.wide ? 'A wider fit would need a size above EU 36, which we do not make. Please message us and we will help.' : 'This is longer than our biggest size (EU 36). Please message us and we will help.';
      if (onChange) onChange(null); return;
    }
    out.textContent = 'EU ' + r.eu; age.textContent = '≈ ' + r.age;
    note.textContent = `Foot ${v.toFixed(1)} cm + 1 cm = ${(v + 1).toFixed(1)} cm (${((v + 1) / 2.54).toFixed(1)} in) insole${wide.checked ? ', one size up for wide feet or thick socks' : ''}.`;
    $$('tr[data-eu="' + r.eu + '"]', scope).forEach(x => x.classList.add('hl'));
    if (onChange) onChange(r.eu);
  };
  inp.addEventListener('input', calc); wide.addEventListener('change', calc); calc();
  return calc;
}

/* =====================================================================
   Bottom sheets (size guide + quick add): accessible, body-scroll locked
   ===================================================================== */
const sheetStack = [];
let lastFocus = null;
const syncLock = () => document.body.classList.toggle('lock', sheetStack.length > 0);
function openSheet(el) {
  if (!el) return;
  lastFocus = lastFocus || document.activeElement;
  el.hidden = false; sheetStack.push(el); syncLock();
  requestAnimationFrame(() => { el.classList.add('on'); const f = $('[data-close].icon-btn', el); if (f) f.focus({ preventScroll: true }); });
}
function closeSheet(el) {
  if (!el || el.hidden) return;
  el.classList.remove('on'); const i = sheetStack.indexOf(el); if (i > -1) sheetStack.splice(i, 1); syncLock();
  setTimeout(() => { if (!el.classList.contains('on')) el.hidden = true; }, 260);
  if (!sheetStack.length && lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} lastFocus = null; }
}
document.addEventListener('click', e => { const c = e.target.closest('[data-close]'); if (c) closeSheet(c.closest('.sheet-wrap')); });
document.addEventListener('keydown', e => {
  const top = sheetStack[sheetStack.length - 1]; if (!top) return;
  if (e.key === 'Escape') closeSheet(top);
  if (e.key === 'Tab') { const f = $$('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])', top).filter(x => !x.disabled && x.offsetParent !== null); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
});

/* size guide sheet: foot-length helper + full table; can hand the chosen size back to the caller */
const sizeModal = $('#sizeModal');
let sizeTarget = null;
if (sizeModal) {
  const use = $('#szUse');
  const recalc = bindFinder('sz', eu => { use.dataset.eu = eu || ''; use.hidden = !(sizeTarget && eu); if (eu) use.textContent = 'Select EU ' + eu; });
  use.addEventListener('click', () => { if (sizeTarget && use.dataset.eu) sizeTarget(+use.dataset.eu); closeSheet(sizeModal); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-open-size]'); if (!b) return;
    sizeTarget = b.sizeTarget || null; recalc(); openSheet(sizeModal);   // recalc: the kept measurement shows its "Select EU xx" button again
    T.push({ event: 'size_guide_open', page_type: PAGE_TYPES[page] || 'other' });
  });
}


const LISTS = {};
/* resolves with the promise's value, or null after ms milliseconds (the promise itself keeps running) */
const within = (pr, ms) => Promise.race([pr, new Promise(res => setTimeout(() => res(null), ms))]);
const itemsHTML = items => items.map(i => `<li><span>${esc(i.product)}<small>EU ${esc(i.size)}</small></span><b>× ${+i.qty}</b></li>`).join('');
const itemsOf = list => list.map((i, n) => T.item(i.slug, { size: i.size, qty: i.qty, index: n })).filter(Boolean);
const valueOf = items => T.sum(items);


const el = (form, k) => form.elements.namedItem(k);
const emailOf = form => form.elements.namedItem('email')?.value?.trim() ?? '';   // checkout has no email box; kept for any form that does
const phoneOk = v => /^01[3-9]\d{8}$/.test(v);
/* Bangladesh mobile number: "+88" is fixed in front; the box keeps digits only, starts with 0, and stops at 11 digits. */
function cleanPhone(v) {
  let d = String(v || '').replace(/\D/g, '');
  if (d.startsWith('8801')) d = d.slice(2);     // +8801712... pasted or typed with the country code
  if (d[0] === '1') d = '0' + d;                // 1712... typed without the leading 0
  return d.slice(0, 11);
}
document.addEventListener('input', e => { const t = e.target; if (t && t.name === 'phone' && t.closest('.phone')) { const c = cleanPhone(t.value); if (c !== t.value) t.value = c; } });
/* Incomplete orders: once the mobile number is valid, what the visitor typed is saved so the team can follow up if the order is not finished. */
function watchLead(form, source, getItems) {
  let token = ''; try { token = sessionStorage.getItem('bg_lead') || ''; } catch (e) {}
  if (!token) { token = (Date.now().toString(36) + Math.random().toString(36).slice(2, 12)).toLowerCase(); try { sessionStorage.setItem('bg_lead', token); } catch (e) {} }
  let timer, retryTimer, saved = '', inflight = '', tries = 0, leadPushed = false;
  const bodyNow = () => JSON.stringify({ token, source, phone: el(form, 'phone').value, name: el(form, 'name').value, email: emailOf(form), district: el(form, 'district').value, address: el(form, 'address').value,
    area: el(form, 'district').value || el(form, 'address').value ? (el(form, 'area').value === 'dhaka' ? 'Inside Dhaka' : 'Outside Dhaka') : '',
    items: getItems().map(i => ({ slug: i.slug, size: +i.size || 0, qty: i.qty })), tracking: Object.assign({ page_url: location.href, referrer: document.referrer }, T.attribution().last || {}, T.ids()) });
  /* The Lead event means "a valid mobile number was captured". It is sent once the backend has confirmed the save (right away in demo mode, where nothing is saved). */
  const pushLead = () => { if (leadPushed) return; leadPushed = true; stageEvent('generate_lead', custOf(form), getItems(), el(form, 'area').value, { event_id: 'lead_' + token, lead_type: 'incomplete_checkout', page_type: 'checkout' }); };
  const RETRY = [2000, 5000, 15000, 40000];
  const retry = () => { if (tries >= RETRY.length || form.dataset.done) return; clearTimeout(retryTimer); retryTimer = setTimeout(() => send(false), RETRY[tries++]); };
  /* A body counts as saved only after the backend answered ok. Network errors and 5xx/408/429 are retried with a growing pause; other 4xx answers are final until the form changes. */
  const send = async final => {
    if (!phoneOk(el(form, 'phone').value) || form.dataset.done) return;
    const body = bodyNow(); if (body === saved || body === inflight) return;
    if (!BG.LEAD_ENDPOINT) { saved = body; pushLead(); return; }
    /* leaving the page: a beacon is the most reliable way out; if the browser refuses it (returns false, e.g. over its size limit), fall back to a keepalive request */
    if (final && navigator.sendBeacon) { try { if (navigator.sendBeacon(BG.LEAD_ENDPOINT, new Blob([body], { type: 'text/plain' }))) { saved = body; return; } } catch (e) {} }
    inflight = body;
    try {
      const r = await fetch(BG.LEAD_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body, keepalive: true });
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.ok) { saved = body; tries = 0; pushLead(); }
      else if (r.status >= 500 || r.status === 408 || r.status === 429) retry();
    } catch (e) { retry(); }
    finally { inflight = ''; }
  };
  const later = () => { clearTimeout(timer); timer = setTimeout(() => send(false), 1200); };
  form.addEventListener('input', later); form.addEventListener('change', later);
  addEventListener('pagehide', () => send(true));
}
const rules = {
  name: v => v.trim().length < 2 ? 'Please enter your name' : '',
  phone: v => !phoneOk(v) ? 'Enter your 11-digit mobile number, e.g. 01712345678' : '',
  district: v => !v ? 'Please select your district' : '',
  address: v => v.trim().length < 10 ? 'Please enter your full address' : ''
};
const setErr = (f, msg) => { const s = f.closest('.fld').querySelector('.err'); if (s) s.textContent = msg || ''; f.setAttribute('aria-invalid', msg ? 'true' : 'false'); };
/* On blur only that field is checked (no page jumps while the parent is still filling the form). */
function bindFields(form) {
  const keys = Object.keys(rules).filter(k => el(form, k));
  const check = k => { const f = el(form, k), m = rules[k](f.value); setErr(f, m); return !m; };
  keys.forEach(k => { const f = el(form, k); f.addEventListener(f.tagName === 'SELECT' ? 'change' : 'blur', () => (f.value || f.tagName === 'SELECT') && check(k)); });
  return {
    firstInvalid: () => { const bad = keys.filter(k => !check(k)); return bad.length ? el(form, bad[0]) : null; },
    silentValid: () => keys.every(k => !rules[k](el(form, k).value))
  };
}
/* District decides the default delivery area (Dhaka = inside Dhaka); the parent can still change it. */
function bindDistrict(form) {
  const d = el(form, 'district');
  d.addEventListener('change', () => {
    const r = form.querySelector(`input[name=area][value=${d.value === 'Dhaka' ? 'dhaka' : 'outside'}]`);
    if (d.value && r && !r.checked) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }
  });
}
const newId = () => 'BG' + Date.now().toString(36).toUpperCase().slice(-7);
/* The same order sent again (answer lost, then a retry or a reload) keeps its ID, so the server stores it once. A changed bag or address is a new order. */
const orderId = sig => {
  try { const t = JSON.parse(sessionStorage.getItem('bg_try') || 'null'); if (t && t.sig === sig) return t.id; } catch (e) {}
  const id = newId(); try { sessionStorage.setItem('bg_try', JSON.stringify({ sig, id })); } catch (e) {}
  return id;
};
const areaLabel = a => a === 'dhaka' ? 'Inside Dhaka' : 'Outside Dhaka';
const custOf = form => ({ name: el(form, 'name').value, phone: el(form, 'phone').value, email: emailOf(form), address: el(form, 'address').value, district: el(form, 'district').value });
const buildOrder = (form, source, items, area) => {
  const sub = items.reduce((a, i) => a + i.qty * i.price, 0), del = BG.DELIVERY[area], c = custOf(form);
  const id = orderId(JSON.stringify([items.map(i => [i.slug, i.size, i.qty]), c.name.trim(), c.phone, c.district, c.address.trim(), area]));
  return { id, source, items, name: c.name.trim(), phone: c.phone.trim(), email: c.email.trim(), country: 'Bangladesh', district: c.district,
    address: c.address.trim(), area: areaLabel(area), subtotal: sub, delivery: del, total: sub + del, payment: 'Cash on Delivery', page: location.href, time: new Date().toISOString() };
};
/* Sends the order to ORDER_ENDPOINT. With no endpoint the site is in demo mode: the order is only kept locally. */
async function sendOrder(order) {
  if (BG.ORDER_ENDPOINT) {
    try {
      const r = await fetch(BG.ORDER_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(order) });
      const j = await r.json().catch(() => null);
      if (j && j.ok) {
        /* keep what the server accepted (prices, delivery, total): the Purchase event is built from these, not from today's catalogue */
        if (j.total) { order.total = j.total; order.delivery = j.delivery != null ? j.delivery : order.delivery; }
        if (j.subtotal != null) order.subtotal = j.subtotal;
        if (Array.isArray(j.items)) order.accepted = j.items;
        return { ok: true };
      }
      return { ok: false, msg: j && j.error };
    } catch (e) { return { ok: false }; }
  }
  try { const k = 'bg_demo_orders', all = JSON.parse(localStorage.getItem(k) || '[]'); all.push(order); localStorage.setItem(k, JSON.stringify(all)); } catch (e) {}
  return { ok: true, demo: true };
}
const SEND_ERR = "Sorry, we couldn't place your order. Please check your connection and try again, or call us.";
function sendFailed(res) { const e = $('#sendErr'); e.textContent = res.msg || SEND_ERR; e.hidden = false; $('#submitBtn').disabled = false; e.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
function showDone(order) {
  $('#oid').textContent = '#' + order.id;
  $('#rItems').innerHTML = itemsHTML(order.items);
  $('#rA').textContent = order.address + ', ' + order.district + ' (' + order.area + ')';
  $('#rT').textContent = fmt(order.total); $('#rPh').textContent = order.phone;
  $('#demoNote').hidden = !!BG.ORDER_ENDPOINT;
  $('#done').hidden = false; $('#done').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
const fillCharges = () => { const d = $('#chD'), o = $('#chO'); if (d) d.textContent = fmt(BG.DELIVERY.dhaka); if (o) o.textContent = fmt(BG.DELIVERY.outside); };



/* ---------- the funnel events that need customer data (hashed once, in tracking.js) ---------- */
const fired = new Set();
async function stageEvent(name, cust, items, area, extra) {
  const cd = await T.customerData(cust), its = itemsOf(items), value = valueOf(its), del = BG.DELIVERY[area];
  const payload = Object.assign({ user_data: cd.user_data, meta_user_data: cd.meta_user_data }, T.ids(), extra || {});
  const ecommerce = { value, items: its };
  if (name === 'add_shipping_info') ecommerce.shipping_tier = areaLabel(area);
  if (name === 'add_payment_info') { ecommerce.payment_type = 'Cash on Delivery'; ecommerce.shipping_tier = areaLabel(area); }
  if (name === 'purchase') { ecommerce.transaction_id = payload.transaction_id; ecommerce.shipping = del; ecommerce.tax = 0; }
  return T.ecom(name, ecommerce, payload);
}
/* Purchase event from what the server accepted for this order (items, prices, delivery), never from the current catalogue or settings. */
async function purchaseEvent(o, beforePush) {
  const src = o.accepted && o.accepted.length ? o.accepted : o.items;
  const items = src.map((i, n) => {
    const g = T.item(i.slug, { size: i.size, qty: i.qty, index: n });
    if (!g) return { item_id: i.sku || i.slug, item_name: i.product || i.slug, item_brand: 'Babyglee', item_variant: 'EU ' + i.size, price: i.price, quantity: i.qty, index: n };
    g.price = i.price; g.discount = Math.max(0, ((PR[i.slug] && PR[i.slug].listPrice) || i.price) - i.price); if (i.sku) g.item_id = i.sku; return g;
  });
  /* value = what the customer pays: products + delivery (the prices are already after any discount). shipping is sent separately, as before. */
  const value = o.total != null ? o.total : (o.subtotal != null ? o.subtotal : valueOf(items)) + (o.delivery || 0);
  /* if hashing the customer data stalls, the Purchase is still sent (without it) rather than lost */
  let cd = {}; try { cd = await within(T.customerData({ name: o.name, phone: o.phone, email: o.email, address: o.address, district: o.district }), 2500) || {}; } catch (e) {}
  if (beforePush && beforePush() === false) return;   // already reported for this order (checked again right before the push)
  const payload = Object.assign({ user_data: cd.user_data, meta_user_data: cd.meta_user_data }, T.ids(), { event_id: 'purchase_' + o.id, transaction_id: o.id, order_total: o.total, order_source: 'landing', payment_type: 'Cash on Delivery', shipping_tier: o.area });
  return T.ecom('purchase', { transaction_id: o.id, value, shipping: o.delivery, tax: 0, items }, payload);
}
/* The same details go into the order so the server (Conversions API) can send the matching Purchase with the same event_id. */
async function trackingBlock(cust, order) {
  const cd = await T.customerData(cust);
  return Object.assign({ event_id: 'purchase_' + order.id, user_agent: navigator.userAgent, page_url: location.href, referrer: document.referrer, meta_user_data: cd.meta_user_data, attribution: T.attribution() }, T.ids());
}
/* user_data goes into the dataLayer (no event, so no tag fires) as soon as the name and phone are filled, and again if any detail changes. Every event after that (add_shipping_info, add_payment_info, purchase) can read it. */
let lastUser = '';
async function pushUser(cust) {
  try {
    const cd = await T.customerData(cust), u = cd.user_data;
    if (!u || !u.ph || !u.fn) return;
    const sig = JSON.stringify(u); if (sig === lastUser) return; lastUser = sig;
    T.push({ user_data: u, meta_user_data: cd.meta_user_data, external_id: T.uid() });
  } catch (e) { /* never block the form */ }
}
function watchShipping(form, fields, getItems, area) {
  const upd = () => pushUser(custOf(form));
  form.addEventListener('focusout', upd); form.addEventListener('change', upd); upd();
  const go = () => { if (fired.has('ship') || !fields.silentValid()) return; fired.add('ship'); stageEvent('add_shipping_info', custOf(form), getItems(), area()); };
  form.addEventListener('focusout', go); form.addEventListener('change', go);   // whichever field is completed last (name, phone, district or address) triggers the check
}

/* =====================================================================
   SHOP: product cards (home page and "More styles")
   ===================================================================== */
const imgsOf = s => (PR[s] && PR[s].images && PR[s].images.length) ? PR[s].images : [PR[s].img];
/* The six styles have their own page (window.BG_PAGES, written by tools/build.py); a product added later in Admin uses product.html?p=<slug>. */
const PAGES = window.BG_PAGES || {}, slugsAll = Object.keys(PR);
const urlOf = (s, eu) => { const u = PAGES[s] || 'product.html?p=' + encodeURIComponent(s); return eu ? u + (u.includes('?') ? '&' : '?') + 'eu=' + eu : u; };
const slugHere = page === 'product' ? ($('#pdp').dataset.slug || new URLSearchParams(location.search).get('p') || '') : '';
const nameOf = s => PR[s].name || PR[s].title;
const cardHTML = (s, eu) => {
  const p = PR[s], z = sizesOf(s) || [], l = listOf(s), pr = priceOf(s);
  return `<a class="card${imgsOf(s).length > 1 ? ' photo' : ''}" id="p-${esc(s)}" data-slug="${esc(s)}" href="${esc(urlOf(s, eu))}"><img src="${esc(imgsOf(s)[0])}" alt="${esc(nameOf(s))}" loading="lazy" width="400" height="300"><b>${esc(nameOf(s))}</b><span class="c-p">${fmt(pr)}${l > pr ? ` <s>${fmt(l)}</s> <em>Save ${fmt(l - pr)}</em>` : ''}</span><small>${soldOut(s) ? 'Sold out' : z.length ? 'EU ' + z[0] + '–' + z[z.length - 1] : ''}</small></a>`;
};
/* styles that have this size in stock (size finder on a product page) */
const cardsFor = (eu, not) => slugsAll.filter(s => s !== not && (sizesOf(s) || []).includes(eu) && !outOf(s).includes(eu)).map(s => cardHTML(s, eu).replace(/ id="[^"]*"/, '')).join('');

/* ---------- cart ---------- */
const KEY = 'bg_cart';
const loadCart = () => { try { const c = JSON.parse(localStorage.getItem(KEY) || '[]'); return (Array.isArray(c) ? c : []).filter(i => PR[i.slug] && i.size && i.qty > 0).map(i => ({ ...i, k: i.slug + '|' + i.size })); } catch (e) { return []; } };
let cart = loadCart();
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(cart.map(({ slug, size, qty }) => ({ slug, size, qty })))); } catch (e) {} };
const count = () => cart.reduce((a, i) => a + i.qty, 0);
const subtotal = () => cart.reduce((a, i) => a + i.qty * priceOf(i.slug), 0);
const toOrderItems = list => list.map(i => ({ product: PR[i.slug].title, slug: i.slug, size: i.size, qty: i.qty, price: priceOf(i.slug) }));

/* Checkout: one short line for each pair, with its size as a menu; Edit opens quantity, remove and "add another pair". */
const sizeMenu = i => { const z = sizesOf(i.slug) || [], out = outOf(i.slug), all = z.includes(+i.size) ? z : [+i.size, ...z];
  return `<select class="cl2-s" data-act="size" aria-label="Size of ${esc(nameOf(i.slug))}">${all.map(n => { const no = out.includes(n) || !z.includes(n); return `<option value="${n}"${n === +i.size ? ' selected' : ''}${no ? ' disabled' : ''}>EU ${n}${no ? ' (sold out)' : ''}</option>`; }).join('')}</select>`; };
const lineHTML = (i, open) => `<div class="cl2" data-k="${esc(i.k)}"><img src="${esc(imgsOf(i.slug)[0])}" alt="" width="56" height="42"><div><b>${esc(nameOf(i.slug))}</b><span class="cl2-m">${sizeMenu(i)}<small>Qty ${i.qty}</small></span></div><b class="cl2-p">${fmt(i.qty * priceOf(i.slug))}</b><button type="button" class="cl2-e" data-act="edit" aria-expanded="${open}" aria-label="Edit ${esc(nameOf(i.slug))}, EU ${i.size}">${open ? 'Done' : 'Edit'}</button>
  ${open ? `<div class="cl2-x"><div class="qty"><button type="button" data-act="dec" aria-label="Decrease quantity">−</button><output>${i.qty}</output><button type="button" data-act="inc" aria-label="Increase quantity"${i.qty >= 10 ? ' disabled' : ''}>+</button></div><button type="button" class="rm" data-act="rm">Remove</button><a href="index.html#shop">Add another pair</a></div>` : ''}</div>`;

let onCartChange = () => {};
function refresh() {
  const n = count();
  $$('.js-cart-count').forEach(c => { c.textContent = n; c.classList.toggle('on', n > 0); });
  onCartChange();
}
function change(k, d) {
  const i = cart.find(x => x.k === k); if (!i) return;
  if (d < 0) T.ecom('remove_from_cart', { value: priceOf(i.slug), items: [T.item(i.slug, { size: i.size, qty: 1 })] });
  const before = i.qty; i.qty += d; if (i.qty < 1) cart = cart.filter(x => x !== i); else i.qty = Math.min(10, i.qty);
  persist(); refresh();
  if (d > 0 && i.qty > before) T.ecom('add_to_cart', { value: priceOf(i.slug), items: [T.item(i.slug, { size: i.size, qty: 1 })] });   // one more pair added from the cart
}
function removeLine(k) {
  const i = cart.find(x => x.k === k); if (!i) return;
  T.ecom('remove_from_cart', { value: priceOf(i.slug) * i.qty, items: [T.item(i.slug, { size: i.size, qty: i.qty })] });
  cart = cart.filter(x => x !== i); persist(); refresh();
}
/* Checkout: another size for a pair already in the bag. Not a new add_to_cart: the pair was counted when it was added. Returns the line's new key, or '' when nothing changed. */
function changeSize(k, eu) {
  const i = cart.find(x => x.k === k); if (!i || +i.size === eu || !(sizesOf(i.slug) || []).includes(eu) || outOf(i.slug).includes(eu)) return '';
  const nk = i.slug + '|' + eu, same = cart.find(x => x.k === nk);
  if (same && same.qty + i.qty > 10) return '';
  if (same) { same.qty += i.qty; cart = cart.filter(x => x !== i); } else { i.size = eu; i.k = nk; }
  persist(); refresh(); T.push({ event: 'select_size', event_id: T.eventId('select_size'), item_id: PR[i.slug].sku, size: 'EU ' + eu });
  return nk;
}
/* Adds pairs (at most 10 of one size). Returns how many were really added; the event reports only those. */
function addToCart(slug, size, qty, extra) {
  const k = slug + '|' + size, ex = cart.find(i => i.k === k), before = ex ? ex.qty : 0, added = Math.min(10, before + qty) - before;
  if (added <= 0) return 0;
  if (ex) ex.qty = before + added; else cart.push({ k, slug, size, qty: added });
  persist(); refresh();
  T.ecom('add_to_cart', { value: priceOf(slug) * added, items: [T.item(slug, { size, qty: added })] }, extra);
  return added;
}


/* ---------- product grids ---------- */
$$('[data-grid]').forEach(g => {
  const not = g.dataset.grid === 'self' ? slugHere : '', list = slugsAll.filter(s => s !== not);
  const listId = not ? 'related' : 'landing', listName = not ? 'More styles' : 'Shop - all styles';
  g.innerHTML = list.length ? list.map(s => cardHTML(s)).join('') : '<p class="empty-note">No products are available right now. Please check back soon.</p>';
  g.addEventListener('click', e => { const c = e.target.closest('.card'); if (c) T.ecom('select_item', { item_list_id: listId, item_list_name: listName, items: [T.item(c.dataset.slug, { index: list.indexOf(c.dataset.slug), listId, listName })] }); });
  const send = () => T.ecom('view_item_list', { item_list_id: listId, item_list_name: listName, items: list.map((s, n) => T.item(s, { index: n, listId, listName })) });
  const first = g.firstElementChild;
  if (!list.length) return;
  if ('IntersectionObserver' in window) { const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { send(); o.disconnect(); } }, { threshold: 0.1 }); o.observe(first); } else send();
});
$$('[data-price]').forEach(e => { if (PR[e.dataset.price]) e.textContent = fmt(priceOf(e.dataset.price)); });
$$('.js-dhaka').forEach(e => { e.textContent = fmt(BG.DELIVERY.dhaka); }); $$('.js-outside').forEach(e => { e.textContent = fmt(BG.DELIVERY.outside); });

/* ---------- reviews: real customer reviews added in Admin > Reviews (text or screenshot); hidden when there are none ---------- */
if ($('#reviews') && RV.length) {
  $('#rvN').textContent = BG.REVIEWS_LABEL || ''; $('#rvN').hidden = !BG.REVIEWS_LABEL;
  $('#rvTrack').innerHTML = RV.map(r => `<figure>${+r.rating > 0 ? `<span class="stars" aria-label="${+r.rating} out of 5">${'★'.repeat(+r.rating)}</span>` : ''}${r.img ? `<button type="button" data-shot="${esc(r.img)}" aria-label="Open review screenshot"><img src="${esc(r.img)}" alt="Review by ${esc(r.name)}" loading="lazy"></button>` : ''}${r.text ? `<blockquote>${esc(r.text)}</blockquote>` : ''}<figcaption>${esc(r.name)}${r.city ? ', ' + esc(r.city) : ''}</figcaption></figure>`).join('');
  $('#rvTrack').addEventListener('click', e => { const b = e.target.closest('[data-shot]'); if (!b) return; $('#shotImg').src = b.dataset.shot; openSheet($('#shotBox')); });
  $('#reviews').hidden = false;
}

/* =====================================================================
   HOME (page 1)
   ===================================================================== */
if (page === 'landing') {
  /* old links and ads: #p-<slug> pointed to a card of the previous one-page shop; it now opens that product (UTMs are kept) */
  const m = /^#p-(.+)$/.exec(location.hash);
  if (m && PR[m[1]]) { const u = urlOf(m[1]), q = location.search.slice(1); location.replace(q ? u + (u.includes('?') ? '&' : '?') + q : u); }
  if (location.hash === '#size') openSheet(sizeModal);
}

/* =====================================================================
   PRODUCT PAGE: photos, size, Add to bag / Buy now
   ===================================================================== */
if (page === 'product' && !PR[slugHere]) { $('#pdp').hidden = true; $('#buyBar').hidden = true; $('#gone').hidden = false; document.body.classList.remove('has-bar'); }
if (page === 'product' && PR[slugHere]) {
  const slug = slugHere, p = PR[slug], sizes = sizesOf(slug) || [], out = outOf(slug), low = p.low || {}, sold = soldOut(slug) || !sizes.length, ims = imgsOf(slug), MAX = 10, name = nameOf(slug);
  let size = 0, want = '';
  if (!PAGES[slug]) document.title = name + ' — Babyglee';
  $('#pName').textContent = name; $('#pPrice').textContent = fmt(priceOf(slug));
  if (listOf(slug) > priceOf(slug)) { $('#pList').textContent = fmt(listOf(slug)); $('#pList').hidden = false; $('#pOff').textContent = 'Save ' + fmt(listOf(slug) - priceOf(slug)); $('#pOff').hidden = false; }
  if (p.priceUsd > 0) { $('#pIntl').textContent = 'International price · €' + p.priceUsd; $('#pIntl').hidden = false; }
  $('#pTag').textContent = p.tag || ''; $('#pTag').hidden = !p.tag;
  $('#pRange').textContent = sizes.length ? 'EU ' + sizes[0] + '–' + sizes[sizes.length - 1] : '';
  $('#buyNow').textContent = sold ? 'Sold out' : 'Buy now · ' + fmt(priceOf(slug));
  if (sold) $('#buyNow').disabled = $('#addBag').disabled = $('#pick').disabled = true;

  /* photos: swipe, arrows, dots */
  const track = $('#gTrack'), dots = $('#gDots');
  track.innerHTML = '';
  ims.forEach((u, i) => { const im = new Image(); im.alt = name + ', photo ' + (i + 1); im.draggable = false; im.width = 1200; im.height = 900; if (i) im.loading = 'lazy'; im.src = u; track.append(im); dots.append(document.createElement('i')); });
  const sync = () => { const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i)); $('#gPrev').hidden = i <= 0; $('#gNext').hidden = i >= ims.length - 1; };
  const step = d => track.scrollBy({ left: d * track.clientWidth, behavior: 'smooth' });
  $('#gPrev').onclick = () => step(-1); $('#gNext').onclick = () => step(1);
  track.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true }); sync(); dots.hidden = ims.length < 2;
  if (ims.length < 2) $('.g').classList.add('solo'); else if (slug !== 'macaw-series') $('.g').classList.add('light');   // one photo = usually a cut-out: show it whole

  // Keep native swipe navigation. A tap opens a scrollable full-resolution view.
  if (ims.length && typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal) {
    const zoom = document.createElement('dialog');
    zoom.className = 'bg-zoom';
    zoom.setAttribute('aria-label', 'Enlarged product photo');
    zoom.innerHTML = '<button type="button" aria-label="Close photo" autofocus>Close ×</button><div tabindex="0"><img alt=""></div>';
    document.body.append(zoom);
    const box = $('div', zoom), image = $('img', zoom);
    const showPhoto = im => {
      image.src = im.currentSrc || im.src; image.alt = im.alt;
      zoom.showModal();
      box.scrollLeft = (box.scrollWidth - box.clientWidth) / 2;
      box.scrollTop = (box.scrollHeight - box.clientHeight) / 2;
    };
    $('button', zoom).onclick = () => zoom.close();
    zoom.onclick = e => { if (e.target === zoom || e.target === image) zoom.close(); };
    track.addEventListener('click', e => { if (e.target.tagName === 'IMG') showPhoto(e.target); });
    const enlarge = document.createElement('button');
    enlarge.type = 'button'; enlarge.className = 'bg-enlarge'; enlarge.textContent = 'Zoom +';
    enlarge.onclick = () => showPhoto(track.children[Math.round(track.scrollLeft / Math.max(1,track.clientWidth))] || track.firstElementChild);
    track.after(enlarge);
  }

  /* size */
  const pick = $('#pickSheet'), added = $('#addedPop');
  $('#pkGrid').innerHTML = sizes.map(n => { const o = out.includes(n); return `<button type="button" class="pk-chip${low[n] ? ' low' : ''}${o ? ' out' : ''}" data-eu="${n}"${o ? ' disabled' : ''}>${n}${o ? '<small>sold out</small>' : ''}</button>`; }).join('');
  const inline = document.createElement('div');
  inline.className = 'bg-sizes'; inline.setAttribute('role','group'); inline.setAttribute('aria-label','EU shoe size');
  if (!sold) {
    inline.innerHTML = $('#pkGrid').innerHTML;
    for (const b of inline.children) {
      b.className = 'bg-size'; b.textContent = b.dataset.eu;
      b.setAttribute('aria-label','EU ' + b.dataset.eu + (b.disabled ? ', sold out' : ''));
      b.setAttribute('aria-pressed','false');
      b.onclick = () => { want = ''; choose(+b.dataset.eu); };
    }
    $('#pick').after(inline);
  }
  const openPick = w => { want = w; openSheet(pick); };
  const choose = eu => {
    if (!sizes.includes(eu) || out.includes(eu)) { $('#pMsg').textContent = `EU ${eu} is not available in this style. Message us on WhatsApp and we will help.`; return; }
    if (size !== eu) T.push({ event: 'select_size', event_id: T.eventId('select_size'), item_id: p.sku, size: 'EU ' + eu });
    size = eu; $('#pMsg').textContent = '';
    $('#pickT').textContent = 'Size: EU ' + eu; $('#pickS').textContent = 'Change'; $('#pick').classList.add('has');
    $$('.pk-chip', pick).forEach(b => b.classList.toggle('on', +b.dataset.eu === eu));
    for (const b of inline.children) b.setAttribute('aria-pressed', String(+b.dataset.eu === eu));
    const w = want; want = ''; closeSheet(pick);
    if (w) act(w);   // the customer already tapped "Buy now" or "Add to bag": carry on without a second tap
  };
  $('#pick').onclick = () => openPick('');
  $('#pkGrid').addEventListener('click', e => { const b = e.target.closest('.pk-chip'); if (b && !b.disabled) choose(+b.dataset.eu); });
  $$('[data-open-size]').forEach(b => { b.sizeTarget = choose; });
  /* size finder: only a size this style has can be selected; otherwise the styles that do have it are offered */
  const inp = $('#szCm'), wide = $('#szWide'), use = $('#szUse'), alt = document.createElement('div'); alt.className = 'sz-alt'; alt.hidden = true; use.after(alt);
  $$('#sizeModal tr[data-eu]').forEach(r => { if (!sizes.includes(+r.dataset.eu)) r.classList.add('na'); });
  const fit = () => {
    const m = /\d+/.exec($('#szOut').textContent), eu = m ? +m[0] : 0, ok = sizes.includes(eu) && !out.includes(eu);
    alt.hidden = !eu || ok; if (!eu || ok) return;
    use.hidden = true;
    const cards = cardsFor(eu, slug), t = document.createElement('p');
    t.textContent = (sizes.includes(eu) ? `EU ${eu} is sold out in ${name}.` : `${name} does not come in EU ${eu}.`) + (cards ? ` These styles have EU ${eu}:` : ' Message us on WhatsApp and we will help.');
    alt.innerHTML = cards ? `<div class="grid">${cards}</div>` : ''; alt.prepend(t);
  };
  const later = () => setTimeout(fit, 0);
  inp.addEventListener('input', later); wide.addEventListener('change', later);
  document.addEventListener('click', e => { if (e.target.closest('[data-open-size]')) later(); });
  $('#pkFind').addEventListener('click', () => { const w = want; closeSheet(pick); want = w; });
  $('#guide').addEventListener('click', () => { want = ''; });

  /* buy */
  const act = kind => {
    if (!size) return openPick(kind);
    if (kind === 'buy') {   // coming back from checkout and tapping "Buy now" again must not double the order
      if (!cart.some(i => i.slug === slug && +i.size === size)) addToCart(slug, size, 1, { buy_now: true });
      location.href = 'checkout.html'; return;
    }
    if (!addToCart(slug, size, 1)) { $('#pMsg').textContent = `You already have the maximum of ${MAX} pairs in EU ${size}.`; return; }
    const n = count();
    $('#apImg').src = ims[0]; $('#apName').textContent = name; $('#apMeta').textContent = `EU ${size} · ${fmt(priceOf(slug))}`;
    $('#apCount').textContent = `Your bag: ${n} ${n === 1 ? 'pair' : 'pairs'}`; $('#apTotal').textContent = fmt(subtotal());
    openSheet(added);
  };
  $('#buyNow').onclick = () => act('buy'); $('#addBag').onclick = () => act('add');
  T.ecom('view_item', { value: priceOf(slug), items: [T.item(slug)] }, { page_type: 'product' });
  const asked = +new URLSearchParams(location.search).get('eu'); if (asked && sizes.includes(asked) && !out.includes(asked)) choose(asked);
}
/* back button: the page may come from the browser's memory with an old bag */
addEventListener('pageshow', e => { if (e.persisted) { cart = loadCart(); refresh(); } });

/* =====================================================================
   CHECKOUT (page 2): everything in the cart, one set of details, Cash on Delivery
   ===================================================================== */
if (page === 'checkout') {
  const form = $('#coForm'); fillCharges();
  const area = () => el(form, 'area').value, lines = () => cart;
  const totals = () => {
    const sub = subtotal(), del = cart.length ? BG.DELIVERY[area()] : 0;
    $('#sSub').textContent = fmt(sub); $('#sDel').textContent = fmt(del); $('#sTot').textContent = fmt(sub + del);
    $('#submitBtn').textContent = 'Place order · ' + fmt(sub + del);
    $('#coGrid').hidden = !cart.length; $('#coEmpty').hidden = !!cart.length;
  };
  let open = '';
  const draw = () => {
    const f = document.activeElement, k = f && f.dataset.act && f.closest('.cl2') ? [f.closest('.cl2').dataset.k, f.dataset.act] : null;
    $('#coLines').innerHTML = lines().map(i => lineHTML(i, i.k === open)).join(''); totals();
    if (k) { const n = $$('.cl2').find(x => x.dataset.k === k[0]), b = n && $(`[data-act=${k[1]}]`, n); if (b) b.focus({ preventScroll: true }); }   // keep the keyboard focus on the same button
  };
  onCartChange = draw; form.addEventListener('change', totals); draw();
  $('#coLines').addEventListener('change', e => {
    if (e.target.dataset.act !== 'size') return;
    const eu = +e.target.value, old = e.target.closest('.cl2').dataset.k, was = cart.length, nk = changeSize(old, eu), say = $('#coMsg');
    if (!nk) { draw(); say.textContent = `You can order at most 10 pairs of one size. Your bag already has EU ${eu}.`; return; }
    if (open === old) { open = nk; draw(); }
    say.textContent = cart.length < was ? `Both lines are now one: EU ${eu}.` : `Size changed to EU ${eu}.`;
    const n = $$('.cl2').find(x => x.dataset.k === nk); if (n) $('.cl2-s', n).focus({ preventScroll: true });
    $('#sendErr').hidden = true; form.dispatchEvent(new Event('change'));   // an incomplete order is saved with the new size
  });
  $('#coLines').addEventListener('click', e => {
    const b = e.target.closest('button[data-act]'); if (!b) return; $('#coMsg').textContent = ''; const k = b.closest('.cl2').dataset.k, a = b.dataset.act;
    if (a === 'edit') { open = open === k ? '' : k; draw(); } else if (a === 'inc') change(k, 1); else if (a === 'dec') change(k, -1); else removeLine(k);
  });
  if (cart.length) {
    T.ecom('view_cart', { value: subtotal(), items: itemsOf(cart) });
    /* begin_checkout fires when the page opens, before the customer has typed anything, so it carries user_data only when this visitor's details are already known (an order placed earlier in this tab); the later steps (add_shipping_info, add_payment_info) and the purchase always carry it. */
    (async () => { const extra = { page_type: 'checkout' }; try { const lo = JSON.parse(sessionStorage.getItem('bg_last_order') || 'null'); if (lo && lo.phone) extra.user_data = (await T.customerData(lo)).user_data; } catch (e) {} T.ecom('begin_checkout', { value: subtotal(), items: itemsOf(cart) }, extra); })();
  }
  const fields = bindFields(form); bindDistrict(form);
  watchShipping(form, fields, lines, area); watchLead(form, 'landing', lines);
  let sending = false;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (sending || !cart.length) return;
    const bad = fields.firstInvalid();
    if (bad) { bad.focus({ preventScroll: true }); bad.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    sending = true; $('#submitBtn').disabled = true; $('#sendErr').hidden = true;
    const cust = custOf(form), order = buildOrder(form, 'landing', toOrderItems(lines()), area());
    /* Tracking must never hold up an order: both tracking steps run together and share one short time limit (1.2 s), then the order goes on. */
    const tbP = trackingBlock(cust, order), apP = stageEvent('add_payment_info', cust, lines(), area());
    await within(Promise.all([tbP, apP]), 1200);
    order.tracking = await within(tbP, 0) || Object.assign({ event_id: 'purchase_' + order.id, user_agent: navigator.userAgent, page_url: location.href, referrer: document.referrer, attribution: T.attribution() }, T.ids());
    const res = await sendOrder(order);
    if (!res.ok) { sending = false; sendFailed(res); return; }
    form.dataset.done = '1'; try { sessionStorage.removeItem('bg_lead'); sessionStorage.removeItem('bg_try'); } catch (e) {}
    const keep = Object.assign({}, order, { demo: !BG.ORDER_ENDPOINT }); delete keep.tracking;
    try { sessionStorage.setItem('bg_last_order', JSON.stringify(keep)); } catch (e) {}
    cart = []; persist();
    location.href = 'thank-you.html';
  });
}

/* =====================================================================
   THANK YOU (page 3): order summary; the Purchase event fires here once per order
   ===================================================================== */
if (page === 'thanks') {
  let o = null; try { o = JSON.parse(sessionStorage.getItem('bg_last_order') || 'null'); } catch (e) {}
  if (!o || !o.id) $('#noOrder').hidden = false;
  else {
    $('#done').hidden = false; $('#oid').textContent = '#' + o.id;
    $('#rItems').innerHTML = itemsHTML(o.items);
    $('#rA').textContent = o.address + ', ' + o.district + ' (' + o.area + ')'; $('#rT').textContent = fmt(o.total); $('#rPh').textContent = o.phone;
    $('#demoNote').hidden = !o.demo;
    /* The order id is remembered in sessionStorage and localStorage; a reload, a back/forward visit or a later visit never sends the same order again. */
    const k = 'bg_purchased', readDone = () => { let all = []; [sessionStorage, localStorage].forEach(st => { try { all = all.concat(JSON.parse(st.getItem(k) || '[]')); } catch (e) {} }); return all; };
    /* A demo order (no backend) is not a sale: it sends no Purchase unless localStorage bg_track_demo = 1 (for testing the dataLayer). */
    let demoOff = false; try { demoOff = !!o.demo && localStorage.getItem('bg_track_demo') !== '1'; } catch (e) { demoOff = !!o.demo; }
    if (!readDone().includes(o.id) && !demoOff) {
      /* marked in the same moment the event goes into the dataLayer (after the customer data is hashed), so a quick reload cannot send it twice */
      purchaseEvent(o, () => {
        const all = readDone(); if (all.includes(o.id)) return false;
        const next = JSON.stringify(all.concat(o.id).slice(-50)); [sessionStorage, localStorage].forEach(st => { try { st.setItem(k, next); } catch (e) {} });
      }).catch(() => {});
    }
  }
}

/* WhatsApp links in the page: pre-filled with the style the visitor is looking at (never with personal details) */
$$('[data-wa]').forEach(a => { a.href = `https://wa.me/${BG.WHATSAPP}?text=` + encodeURIComponent(page === 'product' && PR[slugHere] ? 'Hi Babyglee, I need help with sizing: ' + nameOf(slugHere) : 'Hi Babyglee, I need help choosing a pair.'); });
document.addEventListener('click', e => { const a = e.target.closest('a[href*="wa.me"]'); if (a) T.push({ event: 'whatsapp_click', event_id: T.eventId('whatsapp'), event_source_url: location.href, external_id: T.ids().external_id, fbp: T.ids().fbp, fbc: T.ids().fbc, page_type: PAGE_TYPES[page] || 'info', link_location: a.dataset.wa || 'page_link' }); });
refresh();
})();
