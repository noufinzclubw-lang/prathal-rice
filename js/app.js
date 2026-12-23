(() => {
const { products, whatsapp } = window.PRATHAL;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const by = id => products.find(p => p.id === id), rs = n => "₹" + n.toLocaleString("en-IN");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const esc = s => s.replace(/[&<>"]/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" }[c]));

/* ---------- cart ---------- */
let cart = {};
try { cart = JSON.parse(localStorage.getItem("prathal-cart")) || {}; } catch {}
for (const k in cart) if (!by(k) || !(cart[k] > 0)) delete cart[k];
const total = () => Object.entries(cart).reduce((t, [k, q]) => t + by(k).price * q, 0);
const count = () => Object.values(cart).reduce((a, b) => a + b, 0);

document.body.insertAdjacentHTML("beforeend", `
<dialog class="drawer" id="cart" aria-labelledby="cart-h">
  <div class="drawer-top"><h2 id="cart-h">Your cart</h2><button class="x" data-close aria-label="Close cart">✕</button></div>
  <div class="lines" id="lines"></div>
  <form class="checkout" id="checkout">
    <label>Name<input name="name" autocomplete="name" required></label>
    <label>Delivery address with PIN code<textarea name="address" rows="2" autocomplete="street-address" required></textarea></label>
    <div class="sum"><span>Approx. total</span><strong id="sum"></strong></div>
    <button class="btn wa" type="submit">Order on WhatsApp</button>
    <p class="fine">Opens WhatsApp with your order filled in. Final price, delivery and payment are confirmed in the chat.</p>
  </form>
</dialog>
<dialog class="quick" id="quick" aria-label="Product details"></dialog>
<div class="toast" id="toast" role="status"></div>`);
const drawer = $("#cart"), quick = $("#quick");

const stepper = (id, q) => `<div class="step"><button type="button" data-dec="${id}" aria-label="Remove one">−</button><output>${q}</output><button type="button" data-inc="${id}" aria-label="Add one">+</button></div>`;
function paint() {
  try { localStorage.setItem("prathal-cart", JSON.stringify(cart)); } catch {}
  const n = count();
  $$(".cart-n").forEach(e => { e.textContent = n; e.hidden = !n; });
  $("#lines").innerHTML = n ? Object.entries(cart).map(([k, q]) => { const p = by(k); return `
    <div class="line"><img src="assets/packs/${k}.webp" alt="" style="--c:${p.color}">
      <div><b>${p.name}</b><small>${p.size} · ${rs(p.price)}</small>${stepper(k, q)}</div><strong>${rs(p.price * q)}</strong></div>`; }).join("")
    : `<div class="empty"><p>Nothing here yet.</p><a class="btn" href="products.html">Browse all products</a></div>`;
  $("#checkout").hidden = !n;
  $("#sum").textContent = rs(total());
  $$("[data-slot]").forEach(e => { const id = e.dataset.slot, q = cart[id];
    e.innerHTML = q ? stepper(id, q) : `<button type="button" class="btn small" data-add="${id}" aria-label="Add ${esc(by(id).name)} to cart">Add to cart</button>`; });
}
let tt;
function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 1900); }
function change(id, d) {
  cart[id] = clamp((cart[id] || 0) + d, 0, 99); if (!cart[id]) delete cart[id];
  paint(); 
}
function openQuick(id) {
  const p = by(id);
  quick.innerHTML = `<button class="x" data-close aria-label="Close">✕</button>
    <div class="q-img" style="--c:${p.color}"><img src="assets/packs/${id}.webp" alt="${esc(p.name)} pack"></div>
    <div class="q-txt"><h2>${p.name}</h2><p>${p.note}</p><p class="price">${rs(p.price)} <small>approx. · ${p.size} pouch</small></p><div data-slot="${id}"></div>
    <a class="link" target="_blank" rel="noopener" href="${wa(`Hello Prathal, I would like to know more about ${p.name} (${p.size}).`)}">Ask about this on WhatsApp</a></div>`;
  paint(); quick.showModal();
}
const wa = t => `https://wa.me/${whatsapp}?text=${encodeURIComponent(t)}`;
document.addEventListener("click", e => {
  const b = e.target.closest("[data-add],[data-inc],[data-dec],[data-close],[data-cart],[data-quick]");
  if (e.target === drawer || e.target === quick) return e.target.close();
  if (!b) return;
  const d = b.dataset;
  // repainting replaces the clicked button, so hand keyboard focus to its replacement
  const refocus = (id, sel) => { const host = b.closest("[data-slot],#lines"); const key = host?.dataset.slot;
    requestAnimationFrame(() => (key ? $$(`[data-slot="${key}"]`).find(x => x === host) : $("#lines"))?.querySelector(`[data-${sel}="${id}"],[data-add="${id}"]`)?.focus({ preventScroll:true })); };
  if (d.add) { change(d.add, 1); toast(by(d.add).name + " added"); refocus(d.add, "inc"); }
  else if (d.inc) { change(d.inc, 1); refocus(d.inc, "inc"); }
  else if (d.dec) { change(d.dec, -1); refocus(d.dec, "dec"); }
  else if ("close" in d) b.closest("dialog").close();
  else if ("cart" in d) { $("#nav")?.classList.remove("open"); drawer.showModal(); }
  else if (d.quick) openQuick(d.quick);
});
$("#checkout").addEventListener("submit", e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const items = Object.entries(cart).map(([k, q], i) => { const p = by(k); return `${i + 1}. ${p.name} (${p.size}) x ${q} = ₹${p.price * q}`; }).join("\n");
  open(wa(`*New order: Prathal*\n\n${items}\n\n*Approx. total: ₹${total()}*\n\nName: ${f.get("name")}\nAddress: ${f.get("address")}\n\nPlease confirm the final price and delivery.`), "_blank", "noopener");
});

/* ---------- product grids ---------- */
const card = p => `<article class="card" style="--c:${p.color}">
  <button class="card-img" data-quick="${p.id}" aria-label="View ${esc(p.name)}"><img src="assets/packs/${p.id}.webp" alt="${esc(p.name)} pack" loading="lazy"></button>
  <h3>${p.name}</h3><div class="card-row"><p class="price">${rs(p.price)} <small>${p.size}</small></p><div data-slot="${p.id}"></div></div></article>`;
const home = $("#home-grid"); if (home) home.innerHTML = products.slice(0, 8).map(card).join("");
const all = $("#all-grid");
if (all) {
  const cats = ["All", ...new Set(products.map(p => p.cat))]; let cat = "All";
  $("#cats").innerHTML = cats.map(c => `<button type="button" aria-pressed="${c === "All"}">${c}</button>`).join("");
  const draw = () => { const q = $("#find").value.trim().toLowerCase(), s = $("#sort").value;
    let l = products.filter(p => (cat === "All" || p.cat === cat) && (p.name + p.note).toLowerCase().includes(q));
    if (s) l.sort((a, b) => s === "lo" ? a.price - b.price : b.price - a.price);
    all.innerHTML = l.length ? l.map(card).join("") : `<p class="none">No product matches that search. Try “puttu” or “wheat”.</p>`; paint(); };
  $("#cats").onclick = e => { const b = e.target.closest("button"); if (!b) return; cat = b.textContent; $$("#cats button").forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); };
  $("#find").oninput = $("#sort").onchange = draw; draw();
}
paint();

/* ---------- nav + contact ---------- */
const nav = $("#nav"), burger = $("#burger");
burger.onclick = () => burger.setAttribute("aria-expanded", nav.classList.toggle("open"));
$("#contact-form")?.addEventListener("submit", e => { e.preventDefault(); const f = new FormData(e.target);
  open(wa(`Hello Prathal,\n\n${f.get("message")}\n\nName: ${f.get("name")}\nEmail: ${f.get("email")}\nPhone: ${f.get("phone")}`), "_blank", "noopener"); });

/* ---------- reveals ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin:"0px 0px -8% 0px" });
$$(".rise").forEach(e => io.observe(e));
$$("video[data-lazy]").forEach(v => new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (!v.src) v.src = v.dataset.lazy; if (!calm) v.play().catch(() => {}); } else v.pause(); }, { rootMargin:"300px" }).observe(v));

/* ---------- scroll-driven film ---------- */
const hero = $("#hero"), cv = $("#film"), ticks = [];
if (hero) {
  const ctx = cv.getContext("2d"), small = matchMedia("(max-width:760px) and (orientation:portrait)").matches;
  const N = small ? 75 : 150, dir = small ? "m" : "d", im = Array(N); let shown = -1, cur = 0;
  const size = () => { const r = Math.min(devicePixelRatio || 1, 1.5); cv.width = cv.clientWidth * r; cv.height = cv.clientHeight * r; shown = -1; };
  const paintFrame = i => { let j = i; for (let k = 0; k < N && !im[j]?.ok; k++) j = i - k >= 0 && im[i - k]?.ok ? i - k : i + k;
    const m = im[j]; if (!m?.ok || shown === j) return; shown = j;
    const s = Math.max(cv.width / m.width, cv.height / m.height), w = m.width * s, h = m.height * s;
    ctx.drawImage(m, (cv.width - w) / 2, (cv.height - h) / 2, w, h); };
  const load = i => new Promise(r => { const m = im[i] = new Image(); m.onload = () => { m.ok = true; if (Math.abs(cur * (N - 1) - i) < 9) shown = -1; r(); }; m.onerror = r; m.src = `assets/frames/${dir}/${String(i).padStart(3, "0")}.webp`; });
  // coarse pass first so scrubbing works early, then fill the gaps
  const order = calm ? [0] : [...new Set([8, 4, 2, 1].flatMap(st => Array.from({ length: Math.ceil(N / st) }, (_, i) => i * st)))];
  load(0).then(() => { let q = order.slice(1); const next = () => q.length && load(q.shift()).then(next); for (let i = 0; i < 6; i++) next(); });
  size(); addEventListener("resize", size);
  const beats = $$(".beat", hero);
  ticks.push(() => {
    const t = calm ? 0 : clamp(-hero.getBoundingClientRect().top / (hero.offsetHeight - innerHeight));
    cur += (t - cur) * (calm ? 1 : .14); if (Math.abs(t - cur) < .0004) cur = t;
    paintFrame(Math.round(cur * (N - 1)));
    if (calm) return;
    beats.forEach(b => { const a = +b.dataset.a, z = +b.dataset.z, i = a ? clamp((cur - a) / .05) : 1, o = z < 1 ? clamp((z - cur) / .05) : 1, v = Math.min(i, o);
      b.style.opacity = v; b.style.transform = `translateY(${(1 - i) * 50 - (1 - o) * 50}px)`; b.style.visibility = v > .01 ? "visible" : "hidden"; });
    hero.style.setProperty("--p", clamp((cur - .74) / .2)); hero.style.setProperty("--t", cur);
  });
}
/* sideways journey through the growing regions */
const trip = $("#trip"), rail = $("#rail"), wide = matchMedia("(min-width:901px)");
if (trip && !calm) {
  const fit = () => { trip.style.height = wide.matches ? rail.scrollWidth - innerWidth + innerHeight + "px" : ""; if (!wide.matches) rail.style.transform = ""; };
  fit(); addEventListener("resize", fit); addEventListener("load", fit); document.fonts?.ready.then(fit); let x = 0;
  ticks.push(() => { if (!wide.matches) return; const max = rail.scrollWidth - innerWidth, t = clamp(-trip.getBoundingClientRect().top, 0, max); x += (t - x) * .16; if (Math.abs(t - x) < .3) x = t; rail.style.transform = `translate3d(${-x}px,0,0)`; $("#trip-bar").style.transform = `scaleX(${max > 0 ? x / max : 0})`; });
}
/* words light up as they pass */
$$(".light").forEach(el => { if (calm) return; el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(" "); const w = $$("span", el);
  ticks.push(() => { const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const t = clamp((innerHeight * .88 - r.top) / (innerHeight * .5)) * w.length; w.forEach((s, i) => s.style.opacity = .22 + .78 * clamp(t - i)); }); });
const bar = $("#bar"); let solid;
(function loop() { const s = scrollY > 40; if (s !== solid) bar.classList.toggle("solid", solid = s); ticks.forEach(f => f()); requestAnimationFrame(loop); })();
})();
