(function () {
  "use strict";

  const T = window.TRIP;
  const PEOPLE = T.people || { me: "Me", wife: "Partner" };
  const other = () => (S.who === "wife" ? PEOPLE.me : S.who === "me" ? PEOPLE.wife : "your partner");
  const STORE_KEY = "jp26-state";
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));

  // ---------- State ----------
  const defaultState = () => ({
    base: T.version,
    days: null,
    addedPlaces: [],
    meta: {},
    done: {},
    checks: {},
    bookings: {},
    who: "",
    asrHanafi: false,
    updatedAt: null,
    dirty: [],
    syncedAt: null,
    expenses: {},
    fx: 150,
    bookingInfo: {},
    attachments: {},
  });
  let S = loadState();
  let ui = { tab: "today", planDay: null, foodCity: "all", foodType: "all", placesCity: "all", placesType: "all", query: "", nearMe: false, mapCity: "all", open: new Set(), explore: "food", editDay: null };
  let myPos = null;
  let map = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultState();
      return Object.assign(defaultState(), JSON.parse(raw));
    } catch (e) {
      return defaultState();
    }
  }
  function save() {
    if (!S.days) S.base = T.version;
    S.updatedAt = new Date().toISOString();
    localStorage.setItem(STORE_KEY, JSON.stringify(S));
  }
  // Record what changed locally so a sync merges it on top of the partner's latest version.
  function touch(path) {
    S.dirty = S.dirty || [];
    if (!S.dirty.includes(path)) S.dirty.push(path);
    save();
    Sync.schedule();
  }

  // ---------- Live sync (Firebase Realtime Database REST API) ----------
  const SYNC_KEY = "jp26-sync";
  const SYNC_FIELDS = ["days", "addedPlaces", "meta", "done", "checks", "bookings", "expenses", "bookingInfo", "attachments"];
  const Sync = (() => {
    let cfg = null;
    try { cfg = JSON.parse(localStorage.getItem(SYNC_KEY) || "null"); } catch (e) { cfg = null; }
    let timer = null, busy = false, again = false, stream = null;
    const status = { state: cfg ? "idle" : "off", at: null, error: "" };

    // State lives in /trips/<space>/{data,updatedAt,by}; attachment files in /trips/<space>/files/<id>.
    const base = () => `${cfg.db.replace(/\/+$/, "")}/trips/${cfg.space}`;
    const pick = (o) => Object.fromEntries(SYNC_FIELDS.map((f) => [f, o[f] ?? null]));
    function merge(remote, local, dirty) {
      const out = clone(remote);
      for (const p of dirty) {
        const dot = p.indexOf(".");
        if (dot < 0) { out[p] = clone(local[p] ?? null); continue; }
        const f = p.slice(0, dot), k = p.slice(dot + 1);
        out[f] = out[f] || {};
        if (local[f] && k in local[f]) out[f][k] = local[f][k];
        else delete out[f][k];
      }
      return out;
    }
    function apply(data) {
      const before = JSON.stringify(pick(S));
      SYNC_FIELDS.forEach((f) => { S[f] = data[f] ?? defaultState()[f]; });
      return before !== JSON.stringify(pick(S));
    }
    function setStatus(state, error = "") {
      status.state = state; status.error = error;
      if (state === "ok") status.at = new Date();
      const el = $("#syncDot");
      if (el) el.textContent = { off: "", idle: "☁️", busy: "☁️…", ok: "☁️✓", error: "☁️⚠" }[state] || "";
    }
    async function run() {
      if (!cfg) return;
      if (busy) { again = true; return; }
      busy = true; setStatus("busy");
      try {
        const [rd, ra] = await Promise.all([fetch(`${base()}/data.json`, { cache: "no-store" }), fetch(`${base()}/updatedAt.json`, { cache: "no-store" })]);
        if (!rd.ok || !ra.ok) throw new Error(`HTTP ${rd.ok ? ra.status : rd.status}`);
        const rawData = await rd.json();
        const remoteData = rawData ? JSON.parse(rawData) : null;
        const remoteAt = await ra.json();
        let changed = false;
        if (S.syncedAt == null) {
          const boot = bootstrapSync(remoteData);
          if (boot.upload) {
            const now = Date.now();
            const put = await fetch(`${base()}.json`, { method: "PATCH", body: JSON.stringify({ data: JSON.stringify(boot.blob), updatedAt: now, by: S.who || "" }) });
            if (!put.ok) throw new Error(`HTTP ${put.status}`);
            S.syncedAt = now;
          } else {
            S.syncedAt = remoteAt || Date.now();
          }
          S.dirty = [];
          save();
          changed = boot.localChanged;
        } else if (!(S.dirty || []).length) {
          if (remoteData && remoteAt !== S.syncedAt) { changed = apply(remoteData); S.syncedAt = remoteAt; save(); }
        } else {
          const merged = remoteData ? merge(remoteData, S, S.dirty) : pick(S);
          const now = Date.now();
          const put = await fetch(`${base()}.json`, { method: "PATCH", body: JSON.stringify({ data: JSON.stringify(merged), updatedAt: now, by: S.who || "" }) });
          if (!put.ok) throw new Error(`HTTP ${put.status}`);
          changed = apply(merged);
          S.dirty = []; S.syncedAt = now; save();
        }
        setStatus("ok");
        if (changed) safeRender();
        Files.syncAll();
      } catch (e) {
        setStatus("error", navigator.onLine === false ? "offline" : String(e.message || e));
      } finally {
        busy = false;
        if (again) { again = false; run(); }
      }
    }
    function listen() {
      if (stream) { stream.close(); stream = null; }
      if (!cfg || !window.EventSource) return;
      stream = new EventSource(`${base()}/updatedAt.json`);
      const onEvt = () => { clearTimeout(listen._t); listen._t = setTimeout(run, 400); };
      stream.addEventListener("put", onEvt);
      stream.addEventListener("patch", onEvt);
    }
    return {
      status,
      get cfg() { return cfg; },
      schedule() { if (!cfg) return; clearTimeout(timer); timer = setTimeout(run, 1200); },
      now: run,
      start() {
        if (!cfg) { setStatus("off"); return; }
        run(); listen();
        if (this.hooked) return;
        this.hooked = true;
        document.addEventListener("visibilitychange", () => { if (!document.hidden && cfg) { run(); if (!stream || stream.readyState === 2) listen(); } });
        window.addEventListener("online", () => { if (cfg) { run(); listen(); } });
      },
      connect(db, space, { pushLocal }) {
        cfg = { db, space };
        localStorage.setItem(SYNC_KEY, JSON.stringify(cfg));
        S.syncedAt = null;
        S.dirty = pushLocal ? SYNC_FIELDS.slice() : [];
        save();
        this.start();
      },
      use(db, space) {
        if (stream) { stream.close(); stream = null; }
        cfg = { db, space };
        localStorage.setItem(SYNC_KEY, JSON.stringify(cfg));
        S.syncedAt = null;
        S.dirty = [];
        save();
        this.start();
      },
      disconnect() {
        if (stream) stream.close();
        stream = null; cfg = null;
        localStorage.removeItem(SYNC_KEY);
        setStatus("off");
      },
      fileUrl(id) { return cfg ? `${base()}/files/${id}.json` : null; },
      joinLink() {
        const code = btoa(JSON.stringify(cfg)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
        return `${location.origin}${location.pathname}#join=${code}`;
      },
    };
  })();

  // First connection to the shared trip: combine this phone with what's already online.
  // An empty phone never overwrites the other phone's expenses, tickets or attachments.
  function bootstrapSync(remote) {
    const R = remote || {};
    const maps = ["addedPlaces", "meta", "done", "checks", "bookings", "expenses", "bookingInfo", "attachments"];
    const blob = {};
    let upload = false, localChanged = false;
    for (const f of maps) {
      const u = Object.assign({}, R[f] || {});
      for (const [k, v] of Object.entries(S[f] || {})) {
        if (v == null) continue;
        if (JSON.stringify(u[k]) !== JSON.stringify(v)) u[k] = v;
      }
      blob[f] = Object.keys(u).length ? u : null;
      if (JSON.stringify(blob[f]) !== JSON.stringify(R[f] ?? null)) upload = true;
      if (JSON.stringify(S[f] ?? null) !== JSON.stringify(blob[f] ?? null) && !(blob[f] == null && !Object.keys(S[f] || {}).length)) {
        S[f] = blob[f] || {};
        localChanged = true;
      }
    }
    if (S.days && !R.days) { blob.days = S.days; upload = true; }
    else if (!S.days && R.days) { S.days = R.days; blob.days = R.days; localChanged = true; }
    else blob.days = R.days ?? S.days ?? null;
    return { upload, localChanged, blob };
  }

  function ensureSync() {
    if (!T.syncDb || !T.syncSpace) { Sync.start(); return; }
    const db = T.syncDb.replace(/\/+$/, "");
    const cur = Sync.cfg;
    if (cur && cur.space === T.syncSpace && cur.db.replace(/\/+$/, "") === db) Sync.start();
    else Sync.use(db, T.syncSpace);
  }
  // ---------- Attachment files: cached on the phone (IndexedDB) for offline use, shared via Firebase ----------
  const Files = (() => {
    let dbp = null;
    const open = () => dbp || (dbp = new Promise((res, rej) => {
      const r = indexedDB.open("jp26-files", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("files");
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    }));
    const tx = async (mode, fn) => {
      const db = await open();
      return new Promise((res, rej) => {
        const t = db.transaction("files", mode);
        const req = fn(t.objectStore("files"));
        t.oncomplete = () => res(req ? req.result : undefined);
        t.onerror = () => rej(t.error);
      });
    };
    const local = { get: (id) => tx("readonly", (st) => st.get(id)), put: (id, v) => tx("readwrite", (st) => st.put(v, id)) };
    async function upload(id, file) {
      const u = Sync.fileUrl(id);
      if (!u) return false;
      try { const r = await fetch(u, { method: "PUT", body: JSON.stringify(file) }); return r.ok; } catch (e) { return false; }
    }
    async function get(id) {
      let f = await local.get(id).catch(() => null);
      if (f) return f;
      const u = Sync.fileUrl(id);
      if (!u) return null;
      try {
        const r = await fetch(u, { cache: "no-store" });
        f = r.ok ? await r.json() : null;
        if (f) await local.put(id, f);
        return f;
      } catch (e) { return null; }
    }
    let running = false;
    // Download partner's files for offline use; (re-)upload ours if the cloud copy is missing.
    async function syncAll() {
      if (running || !Sync.cfg) return;
      running = true;
      try {
        for (const a of Object.values(S.attachments || {})) {
          if (a.type === "link") continue;
          const mine = await local.get(a.id).catch(() => null);
          const u = Sync.fileUrl(a.id);
          if (!mine) { await get(a.id); continue; }
          const r = await fetch(`${u}?shallow=true`, { cache: "no-store" }).catch(() => null);
          if (r && r.ok && (await r.json()) === null) await upload(a.id, mine);
        }
      } finally { running = false; }
    }
    return { get, save: async (id, file) => { await local.put(id, file); return upload(id, file); }, syncAll };
  })();

  // Undo: snapshot synced data before a change; Undo restores it (and syncs the restore).
  const undoStack = [];
  function checkpoint() {
    undoStack.push(clone(Object.fromEntries(SYNC_FIELDS.map((f) => [f, S[f] ?? null]))));
    if (undoStack.length > 20) undoStack.shift();
  }
  function undo() {
    const snap = undoStack.pop();
    if (!snap) return;
    SYNC_FIELDS.forEach((f) => {
      if (JSON.stringify(S[f] ?? null) !== JSON.stringify(snap[f])) { S[f] = snap[f] ?? defaultState()[f]; touch(f); }
    });
    render();
    toast("Undone");
  }

  function safeRender() {
    if (!$("#modal").classList.contains("hidden") || document.activeElement?.id === "search") { safeRender.pending = true; return; }
    render();
  }
  const clone = (o) => JSON.parse(JSON.stringify(o));
  function days() { return S.days || T.days; }
  function editableDays() {
    if (!S.days) S.days = clone(T.days);
    return S.days;
  }
  function allPlaces() { return T.places.concat(S.addedPlaces || []); }
  const placeMap = () => Object.fromEntries(allPlaces().map((p) => [p.id, p]));
  function place(id) { return id ? placeMap()[id] : null; }
  function meta(id) { return S.meta[id] || {}; }
  function setMeta(id, patch) { S.meta[id] = Object.assign({}, S.meta[id], patch); touch("meta." + id); }
  const uid = () => Math.random().toString(36).slice(2, 9);

  // ---------- Helpers ----------
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const cityName = (c) => (T.cities[c] && T.cities[c].name) || c;
  const fmtDate = (iso, opts = { weekday: "short", month: "short", day: "numeric" }) =>
    new Date(iso + "T12:00:00+09:00").toLocaleDateString("en-US", Object.assign({ timeZone: "Asia/Tokyo" }, opts));
  function japanToday() {
    const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    return p;
  }
  function japanNowHM() {
    return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
  }
  // Search by place name (not coordinates) so Google opens the place page with photos and reviews.
  function mapsQuery(p) {
    if (p.q) return p.q;
    const name = p.name.replace(/\s*\([^)]*\)/g, "").replace(/\s*·\s*/g, " ").trim();
    const city = T.cities[p.city] && !["other", "travel", "narita"].includes(p.city) ? cityName(p.city) : "";
    return city && !name.toLowerCase().includes(city.toLowerCase()) ? `${name}, ${city}` : name;
  }
  const mapsUrl = (p) => p.url || (p.cid ? `https://www.google.com/maps?cid=${p.cid}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery(p))}`);
  const dirUrl = (p) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapsQuery(p))}&travelmode=transit`;
  const yen = (n) => `¥${Math.round(n).toLocaleString("en-US")}`;
  const dayTotal = (d) => (d.items || []).reduce((s, it) => {
    const b = baseItems[it.id];
    const y = it.yen != null ? it.yen : b && b.title === it.title ? b.yen || 0 : 0;
    return s + (it.optional ? 0 : y);
  }, 0);
  function distKm(a, b) {
    if (!a || !b || a.lat == null || b.lat == null) return null;
    const R = 6371, dLat = ((b.lat - a.lat) * Math.PI) / 180, dLng = ((b.lng - a.lng) * Math.PI) / 180;
    const x = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  const fmtDist = (km) => (km == null ? "" : km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(km < 10 ? 1 : 0)} km`);
  function toast(msg, opts = {}) {
    const t = $("#toast");
    t.innerHTML = esc(msg) + (opts.undo ? ` <button class="toast-btn" id="toastUndo">Undo</button>` : "");
    t.classList.remove("hidden");
    if (opts.undo) $("#toastUndo").onclick = () => { t.classList.add("hidden"); undo(); };
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.add("hidden"), opts.undo ? 6000 : 2200);
  }
  function openModal(html, onMount) {
    $("#modalBody").innerHTML = html;
    $("#modal").classList.remove("hidden");
    if (onMount) onMount($("#modalBody"));
  }
  function closeModal() { $("#modal").classList.add("hidden"); $("#modalBody").innerHTML = ""; if (safeRender.pending) { safeRender.pending = false; render(); } }

  const HALAL = {
    certified: ["Halal certified", "halal-certified"],
    muslim: ["Muslim-owned / halal", "halal-muslim"],
    friendly: ["Halal menu / Muslim-friendly", "halal-friendly"],
    verify: ["Halal status: check", "halal-verify"],
    no: ["Not halal", "halal-no"],
  };
  const CAT = {
    food: ["🍽️", "Food"], ramen: ["🍜", "Ramen"], wagyu: ["🥩", "Wagyu"], sushi: ["🍣", "Sushi"],
    coffee: ["☕", "Coffee"], sweets: ["🍵", "Matcha & sweets"], shop: ["🛍️", "Shopping"],
    sight: ["⛩️", "Sight"], garden: ["🌿", "Garden / park"], view: ["🌆", "View"], museum: ["🖼️", "Museum"],
    mosque: ["🕌", "Mosque / prayer"], hotel: ["🏨", "Hotel"], transport: ["🚄", "Transport"], area: ["🚶", "Area / walk"],
  };
  const FOOD_CATS = ["food", "ramen", "wagyu", "sushi"];
  const isFood = (p) => FOOD_CATS.includes(p.cat);
  const isTreat = (p) => p.cat === "coffee" || p.cat === "sweets";
  const catIcon = (c) => (CAT[c] ? CAT[c][0] : "📍");
  const KIND_ICON = { flight: "✈️", train: "🚄", walk: "🚶", food: "🍽️", sight: "⛩️", hotel: "🏨", coffee: "☕", shop: "🛍️", prayer: "🕌", rest: "😴", note: "📝", taxi: "🚕", luggage: "🧳" };

  function chipsFor(p, { showCity = true } = {}) {
    const out = [];
    if (showCity && p.city) out.push(`<span class="chip ${p.city}">${esc(cityName(p.city))}${p.area ? " · " + esc(p.area) : ""}</span>`);
    if (p.halal && HALAL[p.halal]) out.push(`<span class="chip ${HALAL[p.halal][1]}">${HALAL[p.halal][0]}</span>`);
    if (p.booking === "required") out.push(`<span class="chip book">Book ahead</span>`);
    else if (p.booking === "recommended") out.push(`<span class="chip book">Booking advised</span>`);
    (p.savedBy || []).forEach((w) => out.push(`<span class="chip ${w}">${w === "me" ? "★ " + esc(PEOPLE.me) : w === "wife" ? "♥ " + esc(PEOPLE.wife) : "Suggested"}</span>`));
    if (p.mustSee) out.push(`<span class="chip fav">Must-see</span>`);
    if (meta(p.id).fav) out.push(`<span class="chip fav">⭐ Favorite</span>`);
    if (meta(p.id).visited) out.push(`<span class="chip booked">✓ Been there</span>`);
    return out.join("");
  }

  // ---------- Day helpers ----------
  function dayIndexForDate(d) { return days().findIndex((x) => x.date === d); }
  function currentDayIndex() {
    const t = japanToday();
    const ds = days();
    if (t < ds[0].date) return -1;
    if (t > ds[ds.length - 1].date) return ds.length - 1;
    return dayIndexForDate(t);
  }
  function dayAnchor(day) {
    const now = japanNowHM();
    const items = day.items || [];
    let pick = null;
    for (const it of items) {
      const p = place(it.place);
      if (!p || p.lat == null) continue;
      if (!pick) pick = p;
      if (it.time && it.time <= now) pick = p;
    }
    return pick || T.cities[day.base || day.city] || T.cities.kyoto;
  }

  // ---------- Rendering ----------
  function render() {
    $$("#tabbar button").forEach((b) => b.classList.toggle("active", b.dataset.tab === ui.tab));
    const v = $("#view");
    const showMap = ui.tab === "explore" && ui.explore === "map";
    if (map) { map.remove(); map = null; }
    const fn = { today: renderToday, plan: renderPlan, explore: renderExplore, money: renderMoney, info: renderInfo }[ui.tab] || renderToday;
    v.innerHTML = fn();
    bindView(v);
    if (showMap) mountMap();
  }

  function prayerBlock(date, cityKey) {
    const c = T.cities[cityKey] || T.cities.kyoto;
    const pt = window.PrayerTimes.compute(date, c.lat, c.lng, { hanafi: S.asrHanafi });
    const isToday = date === japanToday();
    const now = japanNowHM();
    const order = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];
    const next = isToday ? order.find((k) => pt[k] > now) : null;
    return `<div class="prayer-grid">${order.map((k) => `<div class="${k === next ? "next" : ""}"><span>${k === "sunrise" ? "Sunrise" : k[0].toUpperCase() + k.slice(1)}</span><b>${pt[k]}</b></div>`).join("")}</div>
      <div class="tiny muted" style="margin-top:6px">Approx. for ${esc(c.name)} (MWL, Asr ${S.asrHanafi ? "Hanafi" : "standard"}). Confirm with Muslim Pro / local mosque.</div>`;
  }

  const HALAL_SHORT = { certified: "Halal", muslim: "Halal", friendly: "Halal menu", verify: "Check halal", no: "Not halal" };

  function altHtml(day, idx, a, ai, editable) {
    const p = place(a.place);
    const name = a.title || (p ? p.name : "");
    return `<div class="alt-row">
      <div class="grow">
        ${p && p.xiwen ? `<span class="chip wife" title="On Xiwen's list">♥</span> ` : ""}${p ? `<a href="#" data-act="place" data-id="${p.id}"><b>${esc(name)}</b></a>` : `<b>${esc(name)}</b>`}
        ${p && p.halal && isFood(p) ? ` <span class="chip ${HALAL[p.halal][1]}">${HALAL_SHORT[p.halal]}</span>` : ""}
        ${a.why ? `<div class="tiny muted">${esc(a.why)}</div>` : ""}
      </div>
      <div class="row">
        ${p ? `<a class="btn small" href="${mapsUrl(p)}" target="_blank" rel="noopener">Maps</a>` : ""}
        ${editable ? `<button class="btn small" data-act="swap" data-day="${day.id}" data-idx="${idx}" data-alt="${ai}" title="Use this instead">⇄ Swap</button>` : ""}
      </div>
    </div>`;
  }

  const baseItems = Object.fromEntries(T.days.flatMap((d) => d.items || []).map((i) => [i.id, i]));
  function itemHtml(day, it, idx, editable) {
    const editing = editable && ui.editDay === day.id;
    const base = baseItems[it.id];
    if (base && it.title === base.title) {
      if (!it.alt && base.alt) it.alt = clone(base.alt);
      if (it.yen == null && base.yen != null) { it.yen = base.yen; it.cost = base.cost; }
    }
    const p = place(it.place);
    const done = !!S.done[it.id];
    const open = ui.open.has(it.id);
    const icon = KIND_ICON[it.kind] || (p ? catIcon(p.cat) : "•");
    const alts = it.alt || [];
    const hasMore = true;
    const linkedBookings = bookingsForPlace(it.place);
    const spentList = spentForItem(it.id, linkedBookings.map((b) => b.id));
    const atts = attachmentsFor([it.id, ...linkedBookings.map((b) => b.id)]);
    const spent = sumYen(spentList);
    const tags = [];
    if (p && p.halal && isFood(p)) tags.push(`<span class="chip ${HALAL[p.halal][1]}">${HALAL_SHORT[p.halal]}</span>`);
    if ((p && p.xiwen) || it.xiwen) tags.push(`<span class="chip wife" title="On Xiwen's list">♥</span>`);
    if (alts.length) tags.push(`<span class="chip alt-count">⇄ ${alts.length}</span>`);
    if (linkedBookings.some((b) => bstatus(b) === "booked")) tags.push(`<span class="chip booked">🎫 Booked</span>`);
    if (atts.length) tags.push(`<span class="chip">📎 ${atts.length}</span>`);
    let body = "";
    if (open) {
      const links = [];
      if (p) {
        links.push(`<a class="btn small primary" href="${dirUrl(p)}" target="_blank" rel="noopener">Directions</a>`);
        links.push(`<a class="btn small" href="${mapsUrl(p)}" target="_blank" rel="noopener">Google Maps</a>`);
        links.push(`<button class="btn small" data-act="place" data-id="${p.id}">Info</button>`);
      }
      if (it.link) links.push(`<a class="btn small" href="${esc(it.link)}" target="_blank" rel="noopener">${esc(it.linkLabel || "Link")}</a>`);
      body = `<div class="tl-body">
        ${it.notes ? `<div class="tl-notes">${esc(it.notes)}</div>` : ""}
        ${it.cost || spentList.length ? `<div class="tiny muted" style="margin-top:6px">💴 ${it.cost ? `est. ${esc(it.cost)}` : ""}${spentList.length ? `${it.cost ? " · " : ""}spent ${spentList.map((e) => `<a href="#" data-act="editexp" data-id="${e.id}">${yen(e.yen)}</a>`).join(" + ")}` : ""}</div>` : ""}
        ${links.length ? `<div class="row wrap" style="margin-top:8px">${links.join("")}</div>` : ""}
        ${linkedBookings.map((b) => `<button class="btn small" style="margin-top:8px" data-act="booking" data-id="${b.id}">🎫 Booking: ${BOOK_LABEL[bstatus(b)] || bstatus(b)} ›</button>`).join(" ")}
        ${fold(`📎 Attachments${atts.length ? ` (${atts.length})` : ""}`, attachmentsHtml(linkedBookings[0] ? linkedBookings[0].id : it.id, [it.id, ...linkedBookings.map((b) => b.id)]), { open: atts.length > 0 })}
        ${alts.length ? `<div class="alt-box"><h4>Alternatives</h4>${alts.map((a, ai) => altHtml(day, idx, a, ai, editable)).join("")}</div>` : ""}
        <div class="edit-tools"><button data-act="addexp" data-item="${it.id}">💴 Expense</button></div>
      </div>`;
    }
    const tools = editing ? `<div class="edit-tools">
          <button data-act="up" data-day="${day.id}" data-idx="${idx}">↑ Earlier</button>
          <button data-act="down" data-day="${day.id}" data-idx="${idx}">↓ Later</button>
          <button data-act="edit" data-day="${day.id}" data-idx="${idx}">✎ Edit / delete</button>
        </div>` : "";
    return `<li class="tl-item ${done ? "done" : ""} ${it.optional ? "optional" : ""} ${open ? "open" : ""}">
      <div class="tl-time">${esc(it.time || "")}</div>
      <div class="tl-main" ${hasMore ? `data-act="toggle" data-id="${it.id}"` : ""}>
        <div class="tl-title"><span class="kind">${icon}</span>${esc(it.title)}${hasMore ? `<span class="chev-s">${open ? "▴" : "▾"}</span>` : ""}</div>
        ${tags.length && !open ? `<div class="tl-tags">${tags.join("")}</div>` : ""}
        ${body}
        ${tools}
      </div>
      <div class="tl-actions">
        <button class="check ${done ? "on" : ""}" data-act="done" data-id="${it.id}" aria-label="Mark done">${done ? "✓" : ""}</button>
      </div>
    </li>`;
  }

  function fold(title, inner, { open = false, cls = "" } = {}) {
    return `<details class="fold ${cls}" ${open ? "open" : ""}><summary>${title}</summary><div class="fold-body">${inner}</div></details>`;
  }

  function foodPicksHtml(day) {
    if (!day.food || !day.food.length) return "";
    return fold("🍽️ Halal food picks", `<div class="food-picks">${day.food
      .map((f) => {
        const list = (f.places || []).map(place).filter(Boolean);
        return `<div class="food-pick"><div class="meal">${esc(f.meal)}</div>
          ${list.map((p) => `<div class="row between" style="margin-top:5px"><div class="grow"><a href="#" data-act="place" data-id="${p.id}"><b>${esc(p.name)}</b></a>
            <div class="tiny muted">${esc(p.area || cityName(p.city))}${p.price ? " · " + esc(p.price) : ""}${p.booking === "required" ? " · <b style='color:var(--bad)'>book ahead</b>" : ""}</div></div>
            ${p.halal ? `<span class="chip ${HALAL[p.halal][1]}">${p.halal === "certified" ? "Certified" : p.halal === "muslim" ? "Halal" : p.halal === "friendly" ? "Halal menu" : p.halal === "verify" ? "Check" : "Not halal"}</span>` : ""}</div>`).join("")}
          ${f.note ? `<div class="tiny muted" style="margin-top:5px">${esc(f.note)}</div>` : ""}</div>`;
      })
      .join("")}</div>`);
  }

  function dayCardHtml(day, { editable = false } = {}) {
    const idx = days().indexOf(day);
    const cityCls = day.city === "travel" ? "travel" : day.base || day.city;
    return `<div class="card city-${cityCls === "kobe" || cityCls === "nara" || cityCls === "uji" ? "kyoto" : cityCls}">
      <div class="day-head">
        <div class="grow">
          <div class="day-date">Day ${idx + 1} · ${fmtDate(day.date, { weekday: "long", month: "short", day: "numeric" })}</div>
          <div class="day-title">${esc(day.title)}</div>
          <div class="place-meta">${(day.chips || [day.city]).map((c) => `<span class="chip ${c}">${esc(cityName(c))}</span>`).join("")}${day.hotel ? `<span class="chip">🏨 ${esc(place(day.hotel)?.name || "")}</span>` : ""}</div>
        </div>
      </div>
      ${day.summary ? `<div class="day-summary" style="margin-top:8px">${esc(day.summary)}</div>` : ""}
      ${(day.alerts || []).length ? fold(`⚠️ ${day.alerts.length === 1 ? "1 heads-up" : day.alerts.length + " heads-ups"} for this day`, day.alerts.map((a) => `<div class="callout ${a.type || "warn"}">${a.html}</div>`).join(""), { cls: "alerts" }) : ""}
      <ul class="timeline">${(day.items || []).map((it, i) => itemHtml(day, it, i, editable)).join("")}</ul>
      ${editable ? (ui.editDay === day.id
        ? `<div class="callout info small" style="margin-top:6px">Editing this day: use ↑ ↓ to reorder, ✎ to edit or delete. Every change can be undone.</div>
           <div class="row wrap"><button class="btn small" data-act="add" data-day="${day.id}">＋ Add stop</button><button class="btn small primary" data-act="editday" data-day="">✓ Done editing</button></div>`
        : `<div class="row wrap" style="margin-top:4px"><button class="btn small ghost" data-act="editday" data-day="${day.id}">✎ Edit this day</button><button class="btn small ghost" data-act="copyday" data-day="${day.id}">Copy as text</button></div>`) : ""}
      <div class="folds">
        ${foodPicksHtml(day)}
        ${(day.alts || []).length ? fold("💡 Ideas & backups", day.alts.map((a) => `<h4>${esc(a.title)}</h4><ul>${a.items.map((x) => `<li>${x}</li>`).join("")}</ul>`).join("")) : ""}
        ${day.date >= "2026-12-10" ? fold("🕌 Prayer times", prayerBlock(day.date, day.prayerCity || day.base || day.city)) : ""}
      </div>
    </div>`;
  }

  function renderToday() {
    const i = currentDayIndex();
    const ds = days();
    if (i === -1) {
      const start = new Date("2026-12-09T10:45:00-08:00");
      const diff = Math.max(0, start - new Date());
      const d = Math.floor(diff / 86400000), h = Math.floor((diff % 86400000) / 3600000);
      const todos = T.bookings.filter((b) => bstatus(b) === "todo");
      return `<div class="card hero">
          <div class="muted small">Wheels up from SFO in</div>
          <div class="countdown">${d} days ${h} h</div>
          <div class="small">UA flight Dec 9 · 10:45 AM → Narita Dec 10</div>
        </div>
        ${todos.length ? `<div class="section-title">To book before you fly (${todos.length})</div>
          <div class="card">${todos.slice(0, 5).map(bookingRow).join("")}
          <button class="btn small" data-tab-go="info" style="margin-top:8px">${todos.length > 5 ? `All ${todos.length} bookings →` : "Booking details →"}</button></div>` : ""}
        <div class="section-title">The trip at a glance</div>
        <div class="card">${ds.map((d, k) => `<div class="row between" style="padding:6px 0;border-top:${k ? "1px dashed var(--line)" : "0"}">
          <a href="#" data-act="pickday" data-day="${d.id}" class="grow small"><b>${fmtDate(d.date)}</b> · <span style="color:var(--ink)">${esc(d.title)}</span></a></div>`).join("")}</div>`;
    }
    const day = ds[i];
    const now = japanNowHM();
    const next = (day.items || []).find((it) => !S.done[it.id] && (!it.time || it.time >= now));
    return `${next ? `<div class="card hero"><div class="muted small">Next up · ${esc(next.time || "")}</div><div class="day-title">${esc(next.title)}</div>
        ${place(next.place) ? `<div class="row wrap" style="margin-top:6px"><a class="btn small primary" href="${dirUrl(place(next.place))}" target="_blank" rel="noopener">Directions</a><button class="btn small" data-act="decide">🎲 Not feeling it? Decide</button></div>` : ""}</div>` : ""}
      ${dayCardHtml(day, { editable: true })}
      ${ds[i + 1] ? `<div class="section-title">Tomorrow</div><div class="card flat"><b>${esc(ds[i + 1].title)}</b><div class="small muted">${esc(ds[i + 1].summary || "")}</div></div>` : ""}`;
  }

  function renderPlan() {
    const ds = days();
    const today = japanToday();
    if (!ui.planDay) {
      const i = currentDayIndex();
      ui.planDay = ds[Math.max(0, i)].id;
    }
    const day = ds.find((d) => d.id === ui.planDay) || ds[0];
    return `<div class="pill-nav">${ds.map((d) => `<button class="${d.id === day.id ? "on" : ""} ${d.date === today ? "today" : ""}" data-act="pickday" data-day="${d.id}">${fmtDate(d.date, { weekday: "short" })}<b>${Number(d.date.slice(8))}</b></button>`).join("")}</div>
      ${dayCardHtml(day, { editable: true })}
      <div class="section-title">Whole trip at a glance</div>
      <div class="card">${ds.map((d, i) => `<div class="row between" style="padding:6px 0;border-top:${i ? "1px dashed var(--line)" : "0"}">
        <a href="#" data-act="pickday" data-day="${d.id}" class="grow"><b>${fmtDate(d.date)}</b> · <span style="color:var(--ink)">${esc(d.title)}</span></a>
        <span class="chip ${d.base || d.city}">${esc(cityName(d.base || d.city))}</span></div>`).join("")}</div>
      ${S.days ? `<div class="tiny muted" style="text-align:center">You have local edits. <a href="#" data-act="resetdays">Reset itinerary to original</a></div>` : ""}`;
  }

  function placeCard(p, origin) {
    const d = origin ? distKm(origin, p) : null;
    return `<div class="card place">
      <div class="row between"><div class="place-name grow">${catIcon(p.cat)} ${esc(p.name)}</div>${d != null ? `<span class="dist">${fmtDist(d)}</span>` : ""}</div>
      <div class="place-meta">${chipsFor(p)}</div>
      ${p.notes ? `<div class="place-notes clamp">${esc(p.notes)}</div>` : ""}
      ${meta(p.id).note ? `<div class="callout info small">📝 ${esc(meta(p.id).note)}</div>` : ""}
      <div class="place-actions">
        <a class="btn small primary" href="${mapsUrl(p)}" target="_blank" rel="noopener">Google Maps</a>
        <a class="btn small" href="${dirUrl(p)}" target="_blank" rel="noopener">Directions</a>
        <button class="btn small ghost" data-act="place" data-id="${p.id}">More…</button>
      </div>
    </div>`;
  }

  function renderList(kind) {
    const isFoodTab = kind === "food";
    const cityKey = isFoodTab ? "foodCity" : "placesCity";
    const typeKey = isFoodTab ? "foodType" : "placesType";
    const cities = [["all", "All"], ["kyoto", "Kyoto"], ["uji", "Uji"], ["nara", "Nara"], ["osaka", "Osaka"], ["kobe", "Kobe"], ["tokyo", "Tokyo"], ["narita", "Narita"], ["other", "Off-route"]];
    const types = isFoodTab
      ? [["all", "All"], ["halal", "Halal only"], ["book", "Needs booking"], ["wagyu", "🥩 Wagyu"], ["ramen", "🍜 Ramen"], ["sushi", "🍣 Sushi"], ["food", "🍽️ Other"], ["treat", "☕🍵 Coffee & matcha"], ["mine", "★ " + PEOPLE.me], ["wife", "♥ " + PEOPLE.wife], ["fav", "⭐ Favs"]]
      : [["all", "All"], ["must", "Must-see"], ["sight", "⛩️ Sights"], ["garden", "🌿 Gardens"], ["view", "🌆 Views"], ["museum", "🖼️ Museums"], ["area", "🚶 Areas"], ["shop", "🛍️ Shops"], ["mosque", "🕌 Mosques"], ["xiwen", "♥ Xiwen's list"], ["mine", "★ " + PEOPLE.me], ["wife", "♥ " + PEOPLE.wife], ["fav", "⭐ Favs"]];
    const q = ui.query.trim().toLowerCase();
    let list = allPlaces().filter((p) => (isFoodTab ? isFood(p) || isTreat(p) : !isFood(p) && !isTreat(p) && p.cat !== "hotel" && p.cat !== "transport"));
    if (ui[cityKey] !== "all") list = list.filter((p) => p.city === ui[cityKey]);
    const t = ui[typeKey];
    list = list.filter((p) => {
      if (t === "all") return true;
      if (t === "halal") return ["certified", "muslim", "friendly"].includes(p.halal);
      if (t === "book") return p.booking === "required" || p.booking === "recommended";
      if (t === "treat") return isTreat(p);
      if (t === "mine") return (p.savedBy || []).includes("me");
      if (t === "xiwen") return p.xiwen;
      if (t === "wife") return (p.savedBy || []).includes("wife");
      if (t === "fav") return meta(p.id).fav;
      if (t === "must") return p.mustSee;
      return p.cat === t;
    });
    if (q) list = list.filter((p) => [p.name, p.area, p.notes, p.city, (p.tags || []).join(" ")].join(" ").toLowerCase().includes(q));
    const origin = ui.nearMe && myPos ? myPos : null;
    if (origin) list.sort((a, b) => (distKm(origin, a) ?? 1e9) - (distKm(origin, b) ?? 1e9));
    else {
      const order = Object.keys(T.cities);
      const rank = (p) => (meta(p.id).fav ? 0 : 1) + (p.mustSee ? 0 : 0.5) + ((p.savedBy || []).length ? 0 : 0.3);
      list.sort((a, b) => order.indexOf(a.city) - order.indexOf(b.city) || rank(a) - rank(b) || a.name.localeCompare(b.name));
    }
    return `${isFoodTab ? `<div class="callout info small">Green = halal certified or Muslim-owned. Light green = halal menu at a mixed restaurant. Yellow = check before you order (not certified; ask about pork, lard, mirin and sake).</div>` : ""}
      <input class="search" id="search" placeholder="Search name, area, notes…" value="${esc(ui.query)}" />
      <div class="filters">${cities.map(([k, l]) => `<button class="filter ${ui[cityKey] === k ? "on" : ""}" data-act="filter" data-key="${cityKey}" data-val="${k}">${l}</button>`).join("")}</div>
      <div class="filters">${types.map(([k, l]) => `<button class="filter ${ui[typeKey] === k ? "on" : ""}" data-act="filter" data-key="${typeKey}" data-val="${k}">${l}</button>`).join("")}</div>
      <div class="row between" style="margin:2px 2px 10px"><span class="small muted">${list.length} places</span>
        <div class="row"><button class="btn small ${ui.nearMe ? "primary" : ""}" data-act="nearme">📍 ${ui.nearMe ? "Sorted by distance" : "Near me"}</button><button class="btn small" data-act="newplace">＋ Add place</button></div></div>
      ${list.length ? list.map((p) => placeCard(p, origin)).join("") : `<div class="empty">No matches. Try another filter.</div>`}`;
  }

  function renderMap() {
    const cities = [["all", "All Japan"], ["kyoto", "Kyoto"], ["uji", "Uji"], ["nara", "Nara"], ["osaka", "Osaka"], ["kobe", "Kobe"], ["tokyo", "Tokyo"]];
    return `<div class="filters">${cities.map(([k, l]) => `<button class="filter ${ui.mapCity === k ? "on" : ""}" data-act="mapcity" data-val="${k}">${l}</button>`).join("")}</div>
      <div id="map"></div>
      <div class="row wrap small muted" style="margin-top:8px;gap:12px">
        <span>🟢 Halal food</span><span>🟡 Check halal</span><span>🟤 Coffee/matcha</span><span>🔴 Sights</span><span>🔵 Hotels</span>
        <button class="btn small" data-act="locate">📍 Where am I?</button></div>`;
  }

  function pinColor(p) {
    if (p.cat === "hotel") return "#1d4ed8";
    if (p.cat === "mosque") return "#047857";
    if (isFood(p)) return ["certified", "muslim", "friendly"].includes(p.halal) ? "#16a34a" : "#ca8a04";
    if (isTreat(p)) return "#92400e";
    if (p.cat === "transport") return "#475569";
    return "#dc2626";
  }

  function mountMap() {
    if (!window.L) { $("#map").innerHTML = `<div class="empty">Map needs an internet connection.</div>`; return; }
    map = L.map("map", { zoomControl: true });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
    let ps = allPlaces().filter((p) => p.lat != null && p.city !== "other");
    if (ui.mapCity !== "all") ps = ps.filter((p) => p.city === ui.mapCity);
    const markers = ps.map((p) => {
      const icon = L.divIcon({ className: "", html: `<div class="pin" style="background:${pinColor(p)}"><span>${catIcon(p.cat)}</span></div>`, iconSize: [26, 26], iconAnchor: [13, 26] });
      return L.marker([p.lat, p.lng], { icon }).addTo(map).bindPopup(`<b>${esc(p.name)}</b><br>${esc(p.area || cityName(p.city))}${p.halal && HALAL[p.halal] ? `<br>${HALAL[p.halal][0]}` : ""}<br><a href="${mapsUrl(p)}" target="_blank">Google Maps</a> · <a href="${dirUrl(p)}" target="_blank">Directions</a> · <a href="#" data-act="place" data-id="${p.id}">Info</a>`);
    });
    if (markers.length) map.fitBounds(L.featureGroup(markers).getBounds().pad(0.1));
    else map.setView([35.0, 135.76], 12);
    if (myPos) L.circleMarker([myPos.lat, myPos.lng], { radius: 8, color: "#2563eb", fillOpacity: 0.8 }).addTo(map);
    map.on("popupopen", (e) => bindView(e.popup.getElement()));
    setTimeout(() => map && map.invalidateSize(), 100);
  }

  // ---------- Attachments (tickets, QR codes, PDFs, links) ----------
  const attachmentsFor = (refs) => Object.values(S.attachments || {}).filter((a) => refs.includes(a.ref)).sort((a, b) => a.at - b.at);
  const bookingsForPlace = (pid) => (pid ? T.bookings.filter((b) => b.place === pid) : []);
  const attIcon = (a) => (a.type === "link" ? "🔗" : a.type.startsWith("image/") ? "🖼️" : a.type === "application/pdf" ? "📄" : "📎");

  function attachmentsHtml(ref, refs = [ref]) {
    const list = attachmentsFor(refs);
    return `<div class="att-list">
      ${list.map((a) => `<div class="att-row" data-act="viewatt" data-id="${a.id}">
        ${a.type.startsWith("image/") ? `<img class="att-thumb" data-thumb="${a.id}" alt="" />` : `<span class="att-ico">${attIcon(a)}</span>`}
        <span class="grow small"><b>${esc(a.name)}</b><br><span class="tiny muted">${PEOPLE[a.by] ? esc(PEOPLE[a.by]) + " · " : ""}${new Date(a.at).toLocaleDateString()}</span></span>
        <span class="muted">›</span></div>`).join("")}
      <div class="row wrap" style="margin-top:6px">
        <label class="btn small">📷 Photo / screenshot<input type="file" accept="image/*" hidden data-attach="${ref}" /></label>
        <label class="btn small">📄 PDF / file<input type="file" accept="application/pdf,image/*" hidden data-attach="${ref}" /></label>
        <button class="btn small" data-act="addlink" data-ref="${ref}">🔗 Link</button>
      </div>
    </div>`;
  }

  async function loadThumbs(root) {
    for (const img of $$("img[data-thumb]", root)) {
      const f = await Files.get(img.dataset.thumb);
      if (f) img.src = f.data;
      else img.replaceWith(Object.assign(document.createElement("span"), { className: "att-ico", textContent: "⏳" }));
    }
  }

  function readFile(file) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  }
  async function shrinkImage(file) {
    const url = await readFile(file);
    if (file.size < 600 * 1024) return { data: url, type: file.type };
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const scale = Math.min(1, 1800 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return { data: c.toDataURL("image/jpeg", 0.9), type: "image/jpeg" };
  }

  async function addAttachment(ref, file) {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) { toast("File is too big (max 8 MB)"); return; }
    toast("Saving…");
    const isImg = file.type.startsWith("image/");
    const { data, type } = isImg ? await shrinkImage(file) : { data: await readFile(file), type: file.type || "application/octet-stream" };
    const id = uid() + uid();
    const name = prompt("Name for this attachment:", isImg ? "QR code / ticket" : file.name) || file.name;
    const uploaded = await Files.save(id, { name, type, data });
    checkpoint();
    S.attachments = S.attachments || {};
    S.attachments[id] = { id, ref, name, type, size: data.length, at: Date.now(), by: S.who || "" };
    touch("attachments." + id);
    render();
    if (!$("#modal").classList.contains("hidden") && $("#modalBody [data-reopen]")) reopenModal();
    toast(Sync.cfg && !uploaded ? "Saved on this phone; it will sync when you're online" : "Attachment saved");
  }

  function addLinkModal(ref) {
    openModal(`<h3>🔗 Add a link</h3><form class="form" id="lkForm">
      <label>Link<input name="url" type="url" required placeholder="https://… (ticket, booking confirmation, Wallet pass)" /></label>
      <label>Name<input name="name" placeholder="e.g. Shibuya Sky ticket" /></label>
      <button class="btn primary">Save</button></form>`, (el) => {
      $("#lkForm", el).onsubmit = (e) => {
        e.preventDefault();
        const id = uid() + uid();
        checkpoint();
        S.attachments = S.attachments || {};
        S.attachments[id] = { id, ref, name: e.target.name.value.trim() || "Link", type: "link", url: e.target.url.value.trim(), at: Date.now(), by: S.who || "" };
        touch("attachments." + id); closeModal(); render(); toast("Link saved", { undo: true });
      };
    });
  }

  async function viewAttachment(id) {
    const a = S.attachments[id];
    if (!a) return;
    const footer = `<div class="row wrap" style="margin-top:12px"><button class="btn small" id="attRename">Rename</button><button class="btn small" id="attDel" style="color:var(--bad)">Remove</button></div>`;
    const wire = (el) => {
      $("#attRename", el).onclick = () => { const n = prompt("New name:", a.name); if (n) { S.attachments[id].name = n; touch("attachments." + id); render(); viewAttachment(id); } };
      $("#attDel", el).onclick = () => { if (!confirm(`Remove “${a.name}”?`)) return; checkpoint(); delete S.attachments[id]; touch("attachments." + id); closeModal(); render(); toast("Attachment removed", { undo: true }); };
    };
    if (a.type === "link") {
      openModal(`<h3>🔗 ${esc(a.name)}</h3><p class="small" style="word-break:break-all">${esc(a.url)}</p><a class="btn primary" href="${esc(a.url)}" target="_blank" rel="noopener">Open link</a>${footer}`, wire);
      return;
    }
    openModal(`<h3>${attIcon(a)} ${esc(a.name)}</h3><div id="attBody" class="muted small">Loading…</div>${footer}`, wire);
    const f = await Files.get(id);
    const body = $("#attBody");
    if (!body) return;
    if (!f) { body.textContent = "Not available offline yet. Connect to the internet once to download it."; return; }
    if (a.type.startsWith("image/")) {
      body.innerHTML = `<div class="tiny muted" style="margin-bottom:6px">Tip: turn your screen brightness up when scanning.</div><img src="${f.data}" class="att-full" alt="" />`;
    } else {
      const blob = await (await fetch(f.data)).blob();
      const url = URL.createObjectURL(blob);
      body.innerHTML = `<div class="row wrap"><a class="btn primary" href="${url}" target="_blank" rel="noopener">Open ${a.type === "application/pdf" ? "PDF" : "file"}</a><a class="btn" href="${url}" download="${esc(a.name)}">Download</a></div>`;
    }
  }

  let lastModal = null;
  function reopenModal() { if (lastModal) lastModal(); }

  // ---------- Bookings ----------
  const BOOK_LABEL = { todo: "To do", booked: "Booked ✓", skip: "Not needed", optional: "Optional" };
  const bookingState = (b) => (S.bookingInfo && S.bookingInfo[b.id]) || {};
  const bstatus = (b) => bookingState(b).status || b.status;
  const isSettled = (b) => ["booked", "skip"].includes(bstatus(b));

  function bookingRow(b) {
    const st = bstatus(b);
    const info = bookingState(b);
    return `<div class="booking-row" data-act="booking" data-id="${b.id}">
      <div class="ico">${b.icon}</div>
      <div class="grow">
        <div class="small"><b>${esc(b.title)}</b></div>
        ${b.when ? `<div class="tiny muted">${esc(b.when)}</div>` : ""}
        ${st === "todo" && b.deadline ? `<div class="tiny" style="color:var(--bad);font-weight:700">${esc(b.deadline)}</div>` : ""}
        ${st === "booked" && info.conf ? `<div class="tiny muted">Conf. ${esc(info.conf)}</div>` : ""}
        ${(() => { const paid = sumYen(paidForBooking(b.id)); const n = attachmentsFor([b.id]).length; return paid || n ? `<div class="tiny muted">${paid ? `💴 ${yen(paid)} paid` : ""}${paid && n ? " · " : ""}${n ? `📎 ${n}` : ""}</div>` : ""; })()}
      </div>
      <span class="chip ${st === "booked" ? "booked" : st === "todo" ? "book" : ""}">${BOOK_LABEL[st] || st}</span>
      <span class="muted">›</span>
    </div>`;
  }

  function bookingModal(id) {
    const b = T.bookings.find((x) => x.id === id);
    if (!b) return;
    const info = bookingState(b);
    const st = bstatus(b);
    const p = place(b.place);
    const name = PEOPLE[S.who] || PEOPLE.me;
    const dateEN = b.date ? fmtDate(b.date, { weekday: "long", month: "long", day: "numeric" }) : "";
    const dateJP = b.date ? `${Number(b.date.slice(5, 7))}月${Number(b.date.slice(8))}日` : "";
    const msgEN = b.message || (b.date ? `Hello! I would like to reserve a table for 2 people on ${dateEN}, 2026 at ${b.time}, under the name ${name}. ${b.ask || ""} Thank you very much!`.replace(/\s+/g, " ") : "");
    const msgJP = b.messageJP || (b.date ? `こんにちは。2026年${dateJP} ${b.time}から2名で予約をお願いします。名前は${name}です。${b.askJP || ""}よろしくお願いいたします。` : "");
    const btn = (h, i) => {
      const cls = `btn small ${i === 0 ? "primary" : ""}`;
      if (h.kind === "tel") return `<a class="${cls}" href="tel:${h.tel}">📞 ${esc(h.label)}</a>`;
      if (h.kind === "email") return `<a class="${cls}" href="mailto:${h.email}?subject=${encodeURIComponent(b.emailSubject || `Reservation request: ${dateEN} ${b.time || ""}, 2 people`)}&body=${encodeURIComponent(`${msgEN}\n\n${msgJP}`)}">✉️ ${esc(h.label)}</a>`;
      if (h.kind === "wa") return `<a class="${cls}" href="https://wa.me/${h.wa}?text=${encodeURIComponent(msgEN)}" target="_blank" rel="noopener">💬 ${esc(h.label)}</a>`;
      return `<a class="${cls}" href="${esc(h.url)}" target="_blank" rel="noopener">${h.kind === "online" ? "🗓️ " : "🔗 "}${esc(h.label)}</a>`;
    };
    openModal(`<h3>${b.icon} ${esc(b.title)}</h3>
      ${b.when ? `<div class="small"><b>${esc(b.when)}</b></div>` : ""}
      ${b.deadline && st === "todo" ? `<div class="tiny" style="color:var(--bad);font-weight:700;margin-top:2px">${esc(b.deadline)}</div>` : ""}
      ${b.details ? `<p class="small" style="margin:8px 0">${b.details}</p>` : ""}
      ${(b.steps || []).length ? `<div class="section-title" style="margin-top:12px">How to book</div><ol class="small steps">${b.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>` : ""}
      ${(b.how || []).length || p ? `<div class="row wrap" style="margin-top:8px">${(b.how || []).map(btn).join("")}${p ? `<a class="btn small" href="${mapsUrl(p)}" target="_blank" rel="noopener">📍 Google Maps</a>` : ""}</div>` : ""}
      ${msgEN ? `<div class="section-title" style="margin-top:14px">Message to send (if emailing / calling)</div>
        <div class="msg-box"><div class="small" id="msgEN">${esc(msgEN)}</div><button class="btn small" data-copy="msgEN">Copy English</button></div>
        <div class="msg-box"><div class="small" id="msgJP">${esc(msgJP)}</div><button class="btn small" data-copy="msgJP">Copy Japanese</button></div>` : ""}
      <span data-reopen hidden></span>
      <div class="section-title" style="margin-top:14px">🎫 Tickets & attachments</div>
      ${attachmentsHtml(b.id)}
      <div class="section-title" style="margin-top:14px">💴 Payments</div>
      ${(() => { const pl = paidForBooking(b.id); return (pl.length ? pl.map(expRow).join("") + `<div class="small" style="margin-top:4px"><b>Total paid: ${yen(sumYen(pl))}</b></div>` : `<div class="tiny muted">Nothing recorded yet (deposits, prepaid tickets, the bill).</div>`); })()}
      <button class="btn small" style="margin-top:6px" data-act="addpay" data-id="${b.id}">＋ Record payment</button>
      <div class="section-title" style="margin-top:14px">Status</div>
      <div class="segmented" id="stSeg">${["todo", "booked", "skip"].map((k) => `<button type="button" data-st="${k}" class="${(st === k || (k === "todo" && st === "optional")) ? "on" : ""}">${{ todo: "To do", booked: "Booked", skip: "Not needed" }[k]}</button>`).join("")}</div>
      <form class="form" id="bkForm">
        <div id="bookedFields" style="${st === "booked" ? "" : "display:none"}">
          <label>Confirmation # / reference (optional)<input name="conf" value="${esc(info.conf || "")}" /></label>
          <label style="margin-top:8px">Note (optional)<input name="note" value="${esc(info.note || "")}" placeholder="e.g. paid deposit, window table" /></label>
        </div>
        <button class="btn primary" type="submit">Save status</button>
        ${info.at ? `<div class="tiny muted">Last updated ${new Date(info.at).toLocaleString()}${PEOPLE[info.by] ? " by " + esc(PEOPLE[info.by]) : ""}</div>` : ""}
      </form>`, (el) => {
      lastModal = () => bookingModal(id);
      bindView(el);
      loadThumbs(el);
      let chosen = st === "optional" ? "todo" : st;
      $$("#stSeg button", el).forEach((bt) => bt.onclick = () => {
        chosen = bt.dataset.st;
        $$("#stSeg button", el).forEach((x) => x.classList.toggle("on", x === bt));
        $("#bookedFields", el).style.display = chosen === "booked" ? "" : "none";
      });
      $$("[data-copy]", el).forEach((bt) => bt.onclick = () => {
        navigator.clipboard.writeText($("#" + bt.dataset.copy, el).textContent).then(() => toast("Copied"), () => toast("Couldn't copy"));
      });
      $("#bkForm", el).onsubmit = (e) => {
        e.preventDefault();
        if (chosen === st && chosen !== "booked") { closeModal(); return; }
        checkpoint();
        S.bookingInfo = S.bookingInfo || {};
        S.bookingInfo[b.id] = { status: chosen, conf: chosen === "booked" ? e.target.conf.value.trim() : "", note: chosen === "booked" ? e.target.note.value.trim() : "", at: Date.now(), by: S.who || "" };
        touch("bookingInfo." + b.id); closeModal(); render();
        toast(`Marked “${{ todo: "To do", booked: "Booked", skip: "Not needed" }[chosen]}”`, { undo: true });
      };
    });
  }

  function renderInfo() {
    const groups = {};
    T.checklist.forEach((c) => (groups[c.group] = groups[c.group] || []).push(c));
    const cityToday = (() => { const i = currentDayIndex(); const d = days()[Math.max(i, 1)]; return d.prayerCity || d.base || d.city; })();
    const totals = days().map((d) => [d, dayTotal(d)]).filter(([, t]) => t);
    const grand = totals.reduce((s, [, t]) => s + t, 0);
    const todoCount = T.bookings.filter((b) => bstatus(b) === "todo").length;
    const card = (title, inner, opts) => fold(title, inner, Object.assign({ cls: "card" }, opts));
    return `<h2>Trip info</h2>
      ${(() => {
        const pending = T.bookings.filter((b) => !isSettled(b));
        const settled = T.bookings.filter(isSettled);
        return card(`📋 Bookings & reservations${todoCount ? ` <span class="chip book">${todoCount} to do</span>` : ""}`,
          `<div class="tiny muted" style="margin-bottom:4px">Tap any item for step-by-step booking instructions and links.</div>` + pending.map(bookingRow).join("") + (settled.length ? fold(`✓ Booked / not needed (${settled.length})`, settled.map(bookingRow).join("")) : ""), { open: todoCount > 0 });
      })()}
      ${(() => {
        const all = Object.values(S.attachments || {});
        const groups = {};
        all.forEach((a) => (groups[a.ref] = groups[a.ref] || []).push(a));
        const title = (ref) => { const b = T.bookings.find((x) => x.id === ref); if (b) return b.icon + " " + b.title; const f = findItem(ref); return f ? f.it.title : ref === "general" ? "📁 General documents" : "Other"; };
        return card(`🎫 Tickets & documents${all.length ? ` <span class="chip">${all.length}</span>` : ""}`,
          `<div class="tiny muted" style="margin-bottom:6px">QR codes, tickets and confirmations are saved on the phone for offline use. Add them from a booking, a stop, or here.</div>` +
          Object.entries(groups).map(([ref, list]) => `<div class="small" style="margin-top:8px"><b>${esc(title(ref))}</b></div>` + list.map((a) => `<div class="att-row" data-act="viewatt" data-id="${a.id}">${a.type.startsWith("image/") ? `<img class="att-thumb" data-thumb="${a.id}" alt="" />` : `<span class="att-ico">${attIcon(a)}</span>`}<span class="grow small">${esc(a.name)}</span><span class="muted">›</span></div>`).join("")).join("") +
          `<div class="small" style="margin-top:10px"><b>Add a general document</b></div>` + attachmentsHtml("general", ["__none__"]), { open: all.length > 0 });
      })()}
      ${card("💴 Budget & expenses", `<div class="small">Planned ≈ ${yen(grand)} for two (activities, transport, meals). Track real spending in the Money tab.</div><button class="btn small" style="margin-top:8px" data-tab-go="money">Open Money →</button>`)}
      ${card("🕌 Prayer times today", `${prayerBlock(japanToday() >= "2026-12-10" ? japanToday() : "2026-12-10", cityToday)}
        <label class="row small" style="margin-top:8px"><input type="checkbox" data-act="hanafi" ${S.asrHanafi ? "checked" : ""}/> Use Hanafi Asr</label>`)}
      ${card("🥢 Halal card (show to staff)", `<div class="big-jp">${T.halalCard.jp}</div><div class="small muted" style="margin-top:8px">${esc(T.halalCard.en)}</div>
        <button class="btn small" style="margin-top:8px" data-act="fullcard">Show full screen</button>`)}
      ${T.infoSections.map((s) => card(esc(s.title), `<div class="small">${s.html}</div>`)).join("")}
      ${card("🗣️ Useful phrases", T.phrases.map((p) => `<div class="phrase"><div class="jp">${p.jp}</div><div class="ro">${esc(p.ro)}</div><div class="small">${esc(p.en)}</div></div>`).join(""))}
      ${Object.entries(groups).map(([g, items]) => card(`✅ ${esc(g)} <span class="muted small">${items.filter((c) => S.checks[c.id]).length}/${items.length}</span>`, `<div class="checklist">${items.map((c) => `<label><input type="checkbox" data-act="check" data-id="${c.id}" ${S.checks[c.id] ? "checked" : ""}/><span>${c.text}</span></label>`).join("")}</div>`)).join("")}

      <div class="section-title">Sync between phones</div>
      ${syncCard()}

      <div class="section-title">Backup & manual sharing</div>
      <div class="card stack">
        <div class="small">Without sync, changes stay on this device. <b>Share my plan</b> creates a link that loads your exact plan on another phone.</div>
        <div class="row wrap">
          <button class="btn primary" data-act="share">🔗 Share my plan</button>
          <button class="btn" data-act="export">⬇️ Export file</button>
          <label class="btn">⬆️ Import file<input type="file" accept="application/json" id="importFile" hidden /></label>
        </div>
        <div class="tiny muted">Plan version ${esc(T.version)}${S.updatedAt ? ` · last edited on this device ${new Date(S.updatedAt).toLocaleString()}` : ""}</div>
        <button class="btn small" data-act="resetall">Reset everything on this device</button>
      </div>`;
  }

  function renderExplore() {
    const seg = [["food", "🍜 Food"], ["places", "🏯 Places"], ["map", "🗺️ Map"]];
    return `<div class="segmented">${seg.map(([k, l]) => `<button class="${ui.explore === k ? "on" : ""}" data-act="explore" data-val="${k}">${l}</button>`).join("")}</div>
      ${ui.explore === "map" ? renderMap() : renderList(ui.explore)}`;
  }

  // ---------- Expenses ----------
  const EXP_CATS = {
    food: ["🍽️", "Food"], coffee: ["☕", "Coffee & sweets"], transport: ["🚆", "Trains & transit"], taxi: ["🚕", "Taxi"],
    tickets: ["🎟️", "Activities & tickets"], shopping: ["🛍️", "Shopping & gifts"], hotel: ["🏨", "Hotels"], flight: ["✈️", "Flights"], other: ["💳", "Other"],
  };
  const KIND_TO_CAT = { food: "food", coffee: "coffee", train: "transport", taxi: "taxi", sight: "tickets", shop: "shopping", hotel: "hotel", flight: "flight", prayer: "other", luggage: "other" };
  const fx = () => Number(S.fx) || 150;
  const usd = (n) => `$${Math.round(n / fx()).toLocaleString("en-US")}`;
  const expenseList = () => Object.values(S.expenses || {}).sort((a, b) => (b.date + (b.time || "") + b.at).localeCompare(a.date + (a.time || "") + a.at));
  const sumYen = (list) => list.reduce((s, e) => s + (Number(e.yen) || 0), 0);
  const spentForItem = (id, bookingIds = []) => expenseList().filter((e) => e.itemId === id || (e.bookingId && bookingIds.includes(e.bookingId)));
  const paidForBooking = (bid) => expenseList().filter((e) => e.bookingId === bid);
  const whoName = (w) => (w === "shared" ? "Shared" : PEOPLE[w] || "—");

  function findItem(id) {
    for (const d of days()) for (const it of d.items || []) if (it.id === id) return { day: d, it };
    return null;
  }

  function expRow(e) {
    const c = EXP_CATS[e.cat] || EXP_CATS.other;
    const link = e.itemId && findItem(e.itemId);
    const bk = e.bookingId && T.bookings.find((b) => b.id === e.bookingId);
    return `<div class="exp-row" data-act="editexp" data-id="${e.id}">
      <div class="ico">${c[0]}</div>
      <div class="grow"><div class="small"><b>${esc(e.note || (link ? link.it.title : c[1]))}</b></div>
        <div class="tiny muted">${fmtDate(e.date)} · ${esc(c[1])} · ${esc(whoName(e.paidBy))}${bk ? " · 🎫 " + esc(bk.title) : link && e.note ? " · " + esc(link.it.title) : ""}</div></div>
      <div class="amt">${yen(e.yen)}</div>
    </div>`;
  }

  function renderMoney() {
    const list = expenseList();
    const spent = sumYen(list);
    const est = days().reduce((s, d) => s + dayTotal(d), 0);
    const byCat = {};
    list.forEach((e) => (byCat[e.cat] = (byCat[e.cat] || 0) + Number(e.yen)));
    const catMax = Math.max(1, ...Object.values(byCat));
    const byWho = { me: 0, wife: 0, shared: 0 };
    list.forEach((e) => (byWho[e.paidBy] = (byWho[e.paidBy] || 0) + Number(e.yen)));
    const card = (title, inner, opts) => fold(title, inner, Object.assign({ cls: "card" }, opts));
    const tripSpent = sumYen(list.filter((e) => !["hotel", "flight"].includes(e.cat)));
    const groupSum = (cats) => sumYen(list.filter((e) => cats.includes(e.cat)));
    const tiles = [["Total", spent, "💴"], ["Flights", groupSum(["flight"]), "✈️"], ["Hotels", groupSum(["hotel"]), "🏨"], ["Trains & taxis", groupSum(["transport", "taxi"]), "🚆"],
      ["Food & coffee", groupSum(["food", "coffee"]), "🍽️"], ["Activities", groupSum(["tickets"]), "🎟️"], ["Shopping", groupSum(["shopping"]), "🛍️"], ["Other", groupSum(["other"]), "💳"]];
    const fixed = T.bookings.filter((b) => b.fixed);
    return `<h2>Budget & expenses</h2>
      <div class="card hero">
        <div class="muted small">Spent so far</div>
        <div class="big-money">${yen(spent)} <span class="small muted">≈ ${usd(spent)}</span></div>
        <div class="bar"><span style="width:${est ? Math.min(100, (tripSpent / est) * 100) : 0}%"></span></div>
        <div class="small muted">${yen(tripSpent)} on activities, food & transport vs. ≈ ${yen(est)} planned (hotels & flights tracked separately).</div>
        <button class="btn primary block" style="margin-top:10px" data-act="addexp">＋ Add expense</button>
      </div>
      <div class="tiles">${tiles.map(([l, v, i]) => `<div class="tile ${l === "Total" ? "total" : ""}"><span>${i} ${l}</span><b>${yen(v)}</b></div>`).join("")}</div>
      ${card("✈️🏨 Flights, hotels & trains", `<div class="tiny muted" style="margin-bottom:4px">The big costs that aren't stops in the plan. Tap ＋ to record what you paid.</div>` +
        fixed.map((b) => { const paid = sumYen(paidForBooking(b.id)); return `<div class="row between small" style="padding:7px 0;border-top:1px dashed var(--line)"><span class="grow">${b.icon} ${esc(b.title)}</span>${paid ? `<a href="#" data-act="booking" data-id="${b.id}"><b>${yen(paid)}</b></a>` : `<button class="btn small" data-act="addpay" data-id="${b.id}" data-noreturn="1">＋ Record</button>`}</div>`; }).join(""), { open: fixed.some((b) => !paidForBooking(b.id).length) })}
      ${list.length ? card("📊 By category", Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="small" style="margin-top:6px"><div class="row between"><span>${(EXP_CATS[k] || EXP_CATS.other).join(" ")}</span><b>${yen(v)}</b></div><div class="bar cat" style="margin:4px 0 0"><span style="width:${(v / catMax) * 100}%"></span></div></div>`).join(""), { open: true }) : ""}
      ${list.length ? card("👥 Who paid", ["me", "wife", "shared"].filter((w) => byWho[w]).map((w) => `<div class="row between small" style="padding:4px 0"><span>${esc(whoName(w))}</span><b>${yen(byWho[w])}</b></div>`).join("")) : ""}
      ${card("🗓️ By day: planned vs spent", days().map((d) => {
        const dl = list.filter((e) => e.date === d.date);
        const plan = dayTotal(d);
        if (!plan && !dl.length) return "";
        return `<details class="fold"><summary><span class="grow">${fmtDate(d.date)} · ${esc(cityName(d.base || d.city))}</span><span class="small muted">≈${yen(plan)}</span>&nbsp;<b class="small">${dl.length ? yen(sumYen(dl)) : "—"}</b></summary>
          <div class="fold-body">${dl.length ? dl.map(expRow).join("") : `<div class="tiny muted">No expenses logged.</div>`}
          <button class="btn small" style="margin-top:6px" data-act="addexp" data-date="${d.date}">＋ Add for this day</button></div></details>`;
      }).join(""), { open: true })}
      ${card(`🧾 All expenses (${list.length})`, list.length ? list.map(expRow).join("") : `<div class="small muted">Nothing logged yet. Tap “Add expense” above, or open a stop in the plan and tap “💴 Expense”.</div>`)}
      ${card("⚙️ Settings & export", `<label class="form"><span class="small">Exchange rate (yen per US dollar)</span><input type="number" id="fxInput" value="${fx()}" min="50" max="400" step="1" /></label>
        <div class="row wrap" style="margin-top:8px"><button class="btn small" data-act="setfx">Save rate</button><button class="btn small" data-act="exportcsv">⬇️ Export CSV</button></div>`)}`;
  }

  const bookingCat = (b) => (["🌆", "🎨"].includes(b.icon) ? "tickets" : b.icon === "🏨" ? "hotel" : b.icon === "✈️" ? "flight" : ["🚄", "🚆"].includes(b.icon) ? "transport" : "food");
  function expenseModal({ id, itemId, date, bookingId, after } = {}) {
    const existing = id ? S.expenses[id] : null;
    const bk = T.bookings.find((b) => b.id === (bookingId || (existing && existing.bookingId)));
    const link = itemId ? findItem(itemId) : existing && existing.itemId ? findItem(existing.itemId) : null;
    const e = existing || {
      yen: "", cat: bk ? bookingCat(bk) : link ? KIND_TO_CAT[link.it.kind] || "other" : "food",
      date: date || (bk && (bk.payDate || bk.date)) || (link ? link.day.date : japanToday() >= "2026-12-09" && japanToday() <= "2026-12-20" ? japanToday() : "2026-12-10"),
      paidBy: S.who || "shared", note: bk ? bk.title : "", itemId: itemId || "", bookingId: bk ? bk.id : "",
    };
    const est = link && link.it.yen;
    const dayOpts = (d) => {
      const day = days().find((x) => x.date === d);
      return `<option value="">— not linked to a stop —</option>` + (day ? day.items.map((it) => `<option value="${it.id}" ${it.id === (e.itemId || "") ? "selected" : ""}>${esc(it.time || "")} ${esc(it.title)}</option>`).join("") : "");
    };
    openModal(`<h3>${existing ? "Edit expense" : "Add expense"}</h3>
      ${bk ? `<div class="small muted" style="margin-bottom:8px">Payment for: <b>${esc(bk.title)}</b></div>` : link ? `<div class="small muted" style="margin-bottom:8px">For: <b>${esc(link.it.title)}</b>${est ? ` · plan estimate ≈ ${yen(est)}` : ""}</div>` : ""}
      <form class="form" id="expForm">
        <div class="row">
          <label class="grow">Amount<input name="amount" type="number" inputmode="decimal" min="0" step="any" required value="${existing ? e.yen : ""}" placeholder="${est ? est : "e.g. 1800"}" /></label>
          <label style="width:90px">Currency<select name="cur"><option value="JPY">¥ JPY</option><option value="USD">$ USD</option></select></label>
        </div>
        ${est && !existing ? `<button type="button" class="btn small" id="useEst">Use estimate (${yen(est)})</button>` : ""}
        <div class="row">
          <label class="grow">Category<select name="cat">${Object.entries(EXP_CATS).map(([k, v]) => `<option value="${k}" ${k === e.cat ? "selected" : ""}>${v[0]} ${v[1]}</option>`).join("")}</select></label>
          <label class="grow">Paid by<select name="paidBy">${["me", "wife", "shared"].map((w) => `<option value="${w}" ${w === e.paidBy ? "selected" : ""}>${esc(whoName(w))}</option>`).join("")}</select></label>
        </div>
        <label>Date<input name="date" type="date" value="${e.date}" /></label>
        <label>Linked stop (optional)<select name="itemId">${dayOpts(e.date)}</select></label>
        <label>Note<input name="note" value="${esc(e.note || "")}" placeholder="e.g. Taxi to Kinkaku-ji, matcha gifts…" /></label>
        <div class="row between"><button class="btn primary" type="submit">Save</button>${existing ? `<button class="btn" type="button" id="delExp" style="color:var(--bad)">Delete</button>` : ""}</div>
      </form>`, (el) => {
      const f = $("#expForm", el);
      f.date.addEventListener("change", () => { f.itemId.innerHTML = dayOpts(f.date.value); });
      const ue = $("#useEst", el);
      if (ue) ue.onclick = () => { f.amount.value = est; f.cur.value = "JPY"; };
      f.onsubmit = (ev) => {
        ev.preventDefault();
        const amt = Number(f.amount.value);
        if (!(amt >= 0)) return;
        checkpoint();
        const eid = existing ? existing.id : uid();
        S.expenses = S.expenses || {};
        S.expenses[eid] = {
          id: eid, yen: Math.round(f.cur.value === "USD" ? amt * fx() : amt), cat: f.cat.value, paidBy: f.paidBy.value,
          date: f.date.value, itemId: f.itemId.value, bookingId: e.bookingId || "", note: f.note.value.trim(), at: existing ? existing.at : Date.now(),
        };
        touch("expenses." + eid); closeModal(); render(); toast("Expense saved", { undo: true });
        if (after) after();
      };
      const del = $("#delExp", el);
      if (del) del.onclick = () => { if (!confirm("Delete this expense?")) return; checkpoint(); delete S.expenses[existing.id]; touch("expenses." + existing.id); closeModal(); render(); toast("Expense deleted", { undo: true }); if (after) after(); };
    });
  }

  function exportCsv() {
    const rows = [["date", "category", "amount_jpy", "amount_usd", "paid_by", "stop", "note"]];
    expenseList().slice().reverse().forEach((e) => {
      const link = e.itemId && findItem(e.itemId);
      rows.push([e.date, (EXP_CATS[e.cat] || EXP_CATS.other)[1], e.yen, (e.yen / fx()).toFixed(2), whoName(e.paidBy), link ? link.it.title : "", e.note || ""]);
    });
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
    a.download = "japan-2026-expenses.csv";
    a.click();
  }

  function syncCard() {
    const st = Sync.status;
    if (Sync.cfg) {
      const label = { ok: "✅ Synced", busy: "🔄 Syncing…", idle: "☁️ Connected", error: "⚠️ Not synced right now" }[st.state] || st.state;
      return `<div class="card stack">
        <div><b>${label}</b>${st.at ? ` <span class="small muted">· ${st.at.toLocaleTimeString()}</span>` : ""}</div>
        ${st.state === "error" ? `<div class="callout warn small">${st.error === "offline" ? "You're offline. Changes are saved here and will sync when you reconnect." : "Couldn't reach the sync server (" + esc(st.error) + "). Changes are kept on this phone and retried automatically."}</div>` : ""}
        <div class="small">Sync is always on. Expenses, tickets, photos and plan changes show up on ${esc(other())}'s phone as soon as that phone is online.</div>
        <button class="btn small" data-act="syncnow">🔄 Sync now</button>
      </div>`;
    }
    return `<div class="card stack"><div class="small muted">Connecting…</div></div>`;
  }

  async function shareText(title, text, url) {
    if (navigator.share) { try { await navigator.share({ title, text, url }); return; } catch (e) { /* fall through */ } }
    try { await navigator.clipboard.writeText(url); toast("Link copied"); }
    catch (e) { openModal(`<h3>${esc(title)}</h3><textarea style="width:100%;height:140px">${esc(url)}</textarea>`); }
  }

  // ---------- Modals ----------
  function placeModal(id) {
    const p = place(id);
    if (!p) return;
    const m = meta(id);
    openModal(`<h3>${catIcon(p.cat)} ${esc(p.name)}</h3>
      <div class="place-meta" style="margin-bottom:8px">${chipsFor(p)}</div>
      ${p.notes ? `<p class="small">${esc(p.notes)}</p>` : ""}
      <dl class="kv">
        ${p.addr ? `<dt>Address</dt><dd>${esc(p.addr)}</dd>` : ""}
        ${p.station ? `<dt>Station</dt><dd>${esc(p.station)}</dd>` : ""}
        ${p.hours ? `<dt>Hours</dt><dd>${esc(p.hours)}</dd>` : ""}
        ${p.price ? `<dt>Price</dt><dd>${esc(p.price)}</dd>` : ""}
        ${p.bookingHow ? `<dt>Booking</dt><dd>${esc(p.bookingHow)}</dd>` : ""}
        ${p.halalNote ? `<dt>Halal</dt><dd>${esc(p.halalNote)}</dd>` : ""}
      </dl>
      <div class="place-actions" style="margin-top:12px">
        <a class="btn small primary" href="${dirUrl(p)}" target="_blank" rel="noopener">Directions</a>
        <a class="btn small" href="${mapsUrl(p)}" target="_blank" rel="noopener">Google Maps</a>
        ${p.bookUrl ? `<a class="btn small" href="${esc(p.bookUrl)}" target="_blank" rel="noopener">Book / website</a>` : ""}
        <button class="btn small" data-act="addplace" data-id="${p.id}">＋ Add to a day</button>
      </div>
      <div class="row wrap" style="margin-top:10px">
        <button class="btn small" data-act="fav" data-id="${p.id}">${m.fav ? "⭐ Unfavorite" : "☆ Favorite"}</button>
        <button class="btn small" data-act="visited" data-id="${p.id}">${m.visited ? "↺ Not visited" : "✓ Been there"}</button>
      </div>
      <form class="form" id="noteForm" style="margin-top:12px"><label>Your note<textarea name="note" placeholder="e.g. Loved it, get the matcha parfait">${esc(m.note || "")}</textarea></label><button class="btn small">Save note</button></form>`,
      (el) => {
        bindView(el);
        $("#noteForm", el).onsubmit = (e) => { e.preventDefault(); setMeta(id, { note: e.target.note.value.trim() }); toast("Note saved"); closeModal(); render(); };
      });
  }

  function placeOptions(selected) {
    const ps = allPlaces().slice().sort((a, b) => a.city.localeCompare(b.city) || a.name.localeCompare(b.name));
    return `<option value="">— none —</option>` + ps.map((p) => `<option value="${p.id}" ${p.id === selected ? "selected" : ""}>${esc(cityName(p.city))} · ${esc(p.name)}</option>`).join("");
  }

  function itemModal(dayId, idx, presetPlace) {
    const ds = days();
    const day = ds.find((d) => d.id === dayId) || ds[Math.max(0, currentDayIndex())];
    const it = idx != null ? day.items[idx] : { time: "", title: presetPlace ? place(presetPlace).name : "", place: presetPlace || "", notes: "", kind: "" };
    openModal(`<h3>${idx != null ? "Edit stop" : "Add a stop"}</h3>
      <form class="form" id="itemForm">
        <label>Day<select name="day">${ds.map((d) => `<option value="${d.id}" ${d.id === day.id ? "selected" : ""}>${fmtDate(d.date)} · ${esc(d.title)}</option>`).join("")}</select></label>
        <div class="row"><label class="grow">Time<input name="time" type="time" value="${esc(it.time)}"/></label>
          <label class="grow">Type<select name="kind">${["", "sight", "food", "coffee", "shop", "train", "walk", "prayer", "hotel", "taxi", "rest", "note"].map((k) => `<option value="${k}" ${k === it.kind ? "selected" : ""}>${k ? (KIND_ICON[k] || "") + " " + k : "auto"}</option>`).join("")}</select></label></div>
        <label>Title<input name="title" required value="${esc(it.title)}"/></label>
        <label>Linked place (for directions)<select name="place">${placeOptions(it.place)}</select></label>
        <label>Notes<textarea name="notes">${esc(it.notes || "")}</textarea></label>
        <label class="row"><input type="checkbox" name="optional" ${it.optional ? "checked" : ""}/> Optional (skip if tired / short on time)</label>
        <div class="row between"><button class="btn primary" type="submit">Save</button>${idx != null ? `<button class="btn" type="button" id="delItem" style="color:var(--bad)">Delete</button>` : ""}</div>
      </form>`, (el) => {
      $("#itemForm", el).onsubmit = (e) => {
        e.preventDefault();
        const f = e.target;
        checkpoint();
        const eds = editableDays();
        const srcDay = eds.find((d) => d.id === day.id);
        const target = eds.find((d) => d.id === f.day.value);
        const data = { id: (idx != null && it.id) || uid(), time: f.time.value, title: f.title.value.trim(), place: f.place.value, notes: f.notes.value.trim(), kind: f.kind.value, optional: f.optional.checked };
        if (idx != null) {
          const old = srcDay.items[idx];
          ["link", "linkLabel", "alt", "altWhy", "cost", "yen"].forEach((k) => { if (old[k] !== undefined) data[k] = old[k]; });
          srcDay.items.splice(idx, 1);
        }
        target.items.push(data);
        target.items.sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
        touch("days"); closeModal(); ui.planDay = target.id; render(); toast("Saved", { undo: true });
      };
      const del = $("#delItem", el);
      if (del) del.onclick = () => { if (!confirm("Delete this stop?")) return; checkpoint(); editableDays().find((d) => d.id === day.id).items.splice(idx, 1); touch("days"); closeModal(); render(); toast("Stop deleted", { undo: true }); };
    });
  }

  function newPlaceModal() {
    openModal(`<h3>Add a place</h3><form class="form" id="npForm">
      <label>Name<input name="name" required/></label>
      <div class="row"><label class="grow">City<select name="city">${Object.entries(T.cities).map(([k, c]) => `<option value="${k}">${esc(c.name)}</option>`).join("")}</select></label>
      <label class="grow">Type<select name="cat">${Object.entries(CAT).map(([k, v]) => `<option value="${k}">${v[0]} ${v[1]}</option>`).join("")}</select></label></div>
      <label>Halal status (food)<select name="halal"><option value="">n/a</option>${Object.entries(HALAL).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join("")}</select></label>
      <label>Google Maps link or address (optional)<input name="addr" placeholder="Paste a Maps link or address"/></label>
      <label>Notes<textarea name="notes"></textarea></label>
      <button class="btn primary">Add</button></form>`, (el) => {
      $("#npForm", el).onsubmit = (e) => {
        e.preventDefault();
        const f = e.target;
        const c = T.cities[f.city.value];
        const addr = f.addr.value.trim();
        const p = { id: "u-" + uid(), name: f.name.value.trim(), city: f.city.value, cat: f.cat.value, halal: f.halal.value || undefined, notes: f.notes.value.trim(), savedBy: [S.who || "me"], lat: c.lat, lng: c.lng, approx: true };
        if (/^https?:\/\//.test(addr)) p.url = addr; else if (addr) p.addr = addr;
        S.addedPlaces.push(p); touch("addedPlaces"); closeModal(); render(); toast("Place added");
      };
    });
  }

  function decideModal(mode) {
    const i = currentDayIndex();
    const planned = days().find((d) => d.id === ui.planDay);
    const day = i >= 0 ? days()[i] : planned || days()[1];
    const origin = myPos || dayAnchor(day);
    const label = { eat: "Something to eat", treat: "Coffee, matcha or sweets", see: "Something to see" };
    if (!mode) {
      openModal(`<h3>🎲 Can't decide?</h3><p class="small muted">The app picks from your saved places near ${myPos ? "you" : "today's plan (" + esc(origin.name || cityName(day.base || day.city)) + ")"}${myPos ? "" : ". Tap 📍 to use your real location"}.</p>
        <div class="stack">
          <button class="btn block primary" data-act="decide" data-mode="eat">🍽️ ${label.eat} (halal)</button>
          <button class="btn block" data-act="decide" data-mode="treat">🍵 ${label.treat}</button>
          <button class="btn block" data-act="decide" data-mode="see">⛩️ ${label.see}</button>
          <button class="btn block" data-act="locate-decide">📍 Use my location</button>
        </div>`, bindView);
      return;
    }
    let ps = allPlaces().filter((p) => p.lat != null && p.city !== "other" && !p.approx);
    if (mode === "eat") ps = ps.filter((p) => isFood(p) && ["certified", "muslim", "friendly"].includes(p.halal));
    if (mode === "treat") ps = ps.filter(isTreat);
    if (mode === "see") ps = ps.filter((p) => ["sight", "garden", "view", "museum", "area", "shop"].includes(p.cat));
    ps = ps.filter((p) => !meta(p.id).visited)
      .map((p) => ({ p, d: distKm(origin, p) }))
      .sort((a, b) => a.d - b.d);
    const near = ps.filter((x) => x.d < 3);
    const pool = (near.length >= 2 ? near : ps.slice(0, 5)).slice(0, 6);
    if (!pool.length) { openModal(`<div class="empty">Nothing saved nearby for that. Try another option.</div>`); return; }
    const weights = pool.map((x) => (meta(x.p.id).fav ? 3 : 1) * ((x.p.savedBy || []).length ? 2 : 1) * (x.p.mustSee ? 1.5 : 1));
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    let pick = pool[0];
    for (let k = 0; k < pool.length; k++) { r -= weights[k]; if (r <= 0) { pick = pool[k]; break; } }
    const others = pool.filter((x) => x !== pick).slice(0, 3);
    openModal(`<div class="muted small">${label[mode]} · near ${myPos ? "you" : esc(origin.name || "today's plan")}</div>
      <h3 style="font-size:20px;margin-top:6px">👉 ${esc(pick.p.name)}</h3>
      ${mode === "eat" && i >= 0 && japanNowHM() < "11:30" ? `<div class="callout info small">Still in your fasting window? <a href="#" data-act="decide" data-mode="treat">Find coffee instead</a>.</div>` : ""}
      <div class="place-meta">${chipsFor(pick.p)}</div>
      <p class="small">${esc(pick.p.notes || "")}</p>
      <div class="small muted">${fmtDist(pick.d)} away${pick.p.hours ? " · " + esc(pick.p.hours) : ""}</div>
      <div class="row wrap" style="margin-top:10px"><a class="btn primary" href="${dirUrl(pick.p)}" target="_blank" rel="noopener">Let's go →</a><button class="btn" data-act="decide" data-mode="${mode}">🎲 Pick again</button></div>
      ${others.length ? `<div class="section-title">Or nearby</div>${others.map((x) => `<div class="row between small" style="padding:5px 0"><a href="#" data-act="place" data-id="${x.p.id}">${esc(x.p.name)}</a><span class="dist">${fmtDist(x.d)}</span></div>`).join("")}` : ""}`, bindView);
  }

  function locate(cb) {
    if (!navigator.geolocation) { toast("Location not available"); return; }
    toast("Finding you…");
    navigator.geolocation.getCurrentPosition(
      (pos) => { myPos = { lat: pos.coords.latitude, lng: pos.coords.longitude, name: "you" }; toast("Location found"); cb && cb(); },
      () => toast("Couldn't get location (check permissions)"),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  // ---------- Share / export ----------
  async function encodeState() {
    const json = JSON.stringify(S);
    if (window.CompressionStream) {
      const cs = new Blob([json]).stream().pipeThrough(new CompressionStream("gzip"));
      const buf = new Uint8Array(await new Response(cs).arrayBuffer());
      let bin = ""; buf.forEach((b) => (bin += String.fromCharCode(b)));
      return "z" + btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }
    return "j" + btoa(unescape(encodeURIComponent(json))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  async function decodeState(s) {
    const kind = s[0];
    const b64 = s.slice(1).replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64);
    if (kind === "z") {
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      const ds = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
      return JSON.parse(await new Response(ds).text());
    }
    return JSON.parse(decodeURIComponent(escape(bin)));
  }
  async function share() {
    const code = await encodeState();
    const url = `${location.origin}${location.pathname}#import=${code}`;
    const who = S.who && PEOPLE[S.who] ? ` from ${PEOPLE[S.who]}` : "";
    if (navigator.share) {
      try { await navigator.share({ title: "Japan 2026 plan" + who, text: "Open to load my latest version of our Japan plan", url }); return; } catch (e) { /* fall through */ }
    }
    try { await navigator.clipboard.writeText(url); toast(`Link copied. Send it to ${other()}.`); }
    catch (e) { openModal(`<h3>Share link</h3><textarea style="width:100%;height:160px">${esc(url)}</textarea>`); }
  }
  function exportFile() {
    const blob = new Blob([JSON.stringify(S, null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `japan-plan-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.json`;
    a.click();
  }
  function applyImported(obj) {
    if (!obj || typeof obj !== "object" || !("done" in obj)) { toast("That doesn't look like a plan file"); return; }
    const keep = { who: S.who, asrHanafi: S.asrHanafi, syncedAt: S.syncedAt };
    S = Object.assign(defaultState(), obj, keep);
    S.dirty = SYNC_FIELDS.slice();
    save(); render(); toast("Plan loaded");
    Sync.schedule();
  }

  // ---------- Events ----------
  function bindView(root) {
    $$("[data-act]", root).forEach((el) => {
      const act = el.dataset.act;
      const evt = el.tagName === "INPUT" ? "change" : "click";
      el.addEventListener(evt, (e) => {
        if (act === "toggle") {
          const hit = e.target.closest("a, button, input, label");
          if (hit && el.contains(hit)) return;
        } else if (el.tagName !== "INPUT") {
          e.preventDefault();
          e.stopPropagation();
        }
        handle(act, el, e);
      });
    });
    $$("[data-tab-go]", root).forEach((el) => el.addEventListener("click", () => { ui.tab = el.dataset.tabGo; render(); }));
    const s = $("#search", root);
    if (s) s.addEventListener("input", () => {
      ui.query = s.value;
      const pos = s.selectionStart;
      render();
      const ns = $("#search"); ns.focus(); ns.setSelectionRange(pos, pos);
    });
    $$("input[data-attach]", root).forEach((inp) => inp.addEventListener("change", () => { const f = inp.files[0]; inp.value = ""; addAttachment(inp.dataset.attach, f); }));
    if ($("img[data-thumb]", root)) loadThumbs(root);
    const imp = $("#importFile", root);
    if (imp) imp.addEventListener("change", async () => {
      const f = imp.files[0]; if (!f) return;
      try { applyImported(JSON.parse(await f.text())); } catch (e) { toast("Couldn't read file"); }
    });
  }

  function handle(act, el) {
    const id = el.dataset.id;
    switch (act) {
      case "done": checkpoint(); S.done[id] = !S.done[id]; touch("done." + id); render(); toast(S.done[id] ? "Marked done" : "Unmarked", { undo: true }); break;
      case "booking": bookingModal(id); break;
      case "addpay": expenseModal({ bookingId: id, after: el.dataset.noreturn ? null : () => bookingModal(id) }); break;
      case "viewatt": viewAttachment(id); break;
      case "addlink": addLinkModal(el.dataset.ref); break;
      case "editday": ui.editDay = el.dataset.day || null; render(); break;
      case "toggle": if (ui.open.has(id)) ui.open.delete(id); else ui.open.add(id); render(); break;
      case "swap": {
        const d = editableDays().find((x) => x.id === el.dataset.day);
        const it = d.items[Number(el.dataset.idx)];
        const ai = Number(el.dataset.alt);
        const a = it.alt[ai];
        const ap = place(a.place);
        const newTitle = a.title || (ap ? ap.name : "");
        if (!confirm(`Use “${newTitle}” instead of “${it.title}”?`)) return;
        checkpoint();
        const outgoing = { title: it.title, place: it.place, why: it.altWhy || "Original plan", notes: it.notes, cost: it.cost, yen: it.yen, kind: it.kind };
        it.altWhy = a.why === "Original plan" ? undefined : a.why;
        it.title = a.title || (ap ? ap.name : it.title);
        it.place = a.place || "";
        it.notes = a.notes != null ? a.notes : a.why || "";
        it.cost = a.cost; it.yen = a.yen;
        it.kind = a.kind || (ap ? (isFood(ap) ? "food" : isTreat(ap) ? "coffee" : "sight") : it.kind);
        it.alt[ai] = outgoing;
        touch("days"); render(); toast("Swapped", { undo: true });
        break;
      }
      case "pickday": ui.planDay = el.dataset.day; ui.tab = "plan"; render(); window.scrollTo(0, 0); break;
      case "up": case "down": {
        const i = Number(el.dataset.idx), j = act === "up" ? i - 1 : i + 1;
        const len = days().find((x) => x.id === el.dataset.day).items.length;
        if (j < 0 || j >= len) return;
        checkpoint();
        const d = editableDays().find((x) => x.id === el.dataset.day);
        [d.items[i], d.items[j]] = [d.items[j], d.items[i]];
        touch("days"); render(); toast("Moved", { undo: true }); break;
      }
      case "edit": itemModal(el.dataset.day, Number(el.dataset.idx)); break;
      case "add": itemModal(el.dataset.day, null); break;
      case "addplace": itemModal(ui.planDay || days()[Math.max(0, currentDayIndex())].id, null, id); break;
      case "place": placeModal(id); break;
      case "fav": setMeta(id, { fav: !meta(id).fav }); placeModal(id); render(); break;
      case "visited": setMeta(id, { visited: !meta(id).visited }); placeModal(id); render(); break;
      case "filter": ui[el.dataset.key] = el.dataset.val; render(); break;
      case "nearme":
        if (ui.nearMe) { ui.nearMe = false; render(); }
        else locate(() => { ui.nearMe = true; render(); });
        break;
      case "newplace": newPlaceModal(); break;
      case "mapcity": ui.mapCity = el.dataset.val; render(); break;
      case "locate": locate(() => render()); break;
      case "decide": decideModal(el.dataset.mode); break;
      case "locate-decide": locate(() => decideModal()); break;
      case "check": S.checks[id] = el.checked; touch("checks." + id); break;
      case "hanafi": S.asrHanafi = el.checked; save(); render(); break;
      case "copyday": {
        const d = days().find((x) => x.id === el.dataset.day);
        const txt = `${fmtDate(d.date)} · ${d.title}\n` + d.items.map((it) => `${it.time || "--:--"}  ${it.title}${it.notes ? " (" + it.notes.split("\n")[0] + ")" : ""}`).join("\n");
        navigator.clipboard.writeText(txt).then(() => toast("Day copied"), () => toast("Couldn't copy"));
        break;
      }
      case "resetdays": if (confirm(`Discard itinerary edits and restore the original plan? (Also resets it for ${other()} if you sync.)`)) { checkpoint(); S.days = null; touch("days"); render(); toast("Itinerary restored", { undo: true }); } break;
      case "resetall": if (confirm("Reset this device? Edits, checkmarks and notes are cleared here (a synced plan reloads from the cloud).")) { S = defaultState(); save(); render(); Sync.now(); } break;
      case "share": share(); break;
      case "explore": ui.explore = el.dataset.val; ui.query = ""; render(); break;
      case "addexp": expenseModal({ itemId: el.dataset.item, date: el.dataset.date }); break;
      case "editexp": expenseModal({ id, after: $("#modalBody [data-reopen]") ? lastModal : null }); break;
      case "setfx": { const v = Number($("#fxInput").value); if (v > 0) { S.fx = v; save(); render(); toast("Rate saved"); } break; }
      case "exportcsv": exportCsv(); break;
      case "createsync": {
        const db = (T.syncDb || ($("#dbUrl") && $("#dbUrl").value) || "").trim();
        if (!/^https:\/\/[\w.-]+\.(firebaseio\.com|firebasedatabase\.app)\/?$/.test(db)) { toast("Enter your Firebase database URL"); return; }
        const bytes = crypto.getRandomValues(new Uint8Array(15));
        const space = Array.from(bytes, (b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("") + "x";
        Sync.connect(db, space, { pushLocal: true });
        render();
        setTimeout(() => shareText("Join our Japan trip plan", "Open this to sync our Japan 2026 plan on your phone", Sync.joinLink()), 300);
        break;
      }
      case "invite": shareText("Join our Japan trip plan", "Open this to sync our Japan 2026 plan on your phone", Sync.joinLink()); break;
      case "syncnow": Sync.now().then(render); break;
      case "unsync": if (confirm("Stop syncing on this phone? Your current plan stays here.")) { Sync.disconnect(); render(); } break;
      case "export": exportFile(); break;
      case "fullcard":
        openModal(`<div class="big-jp" style="font-size:28px">${T.halalCard.jp}</div><p class="small muted">${esc(T.halalCard.en)}</p>`);
        break;
    }
  }

  $("#tabbar").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-tab]");
    if (!b) return;
    ui.tab = b.dataset.tab;
    ui.query = "";
    render();
    window.scrollTo(0, 0);
  });
  $("#decideBtn").addEventListener("click", () => decideModal());
  $("#modalClose").addEventListener("click", closeModal);
  $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeModal(); });

  async function checkImportHash() {
    if (location.hash.startsWith("#join=")) {
      history.replaceState(null, "", location.pathname);
      toast("Sync is automatic. No invite needed.");
      return;
    }
    const m = location.hash.match(/^#import=(.+)$/);
    if (!m) return;
    history.replaceState(null, "", location.pathname);
    try {
      const obj = await decodeState(m[1]);
      const when = obj.updatedAt ? new Date(obj.updatedAt).toLocaleString() : "unknown time";
      const from = PEOPLE[obj.who] ? ` from ${PEOPLE[obj.who]}` : "";
      if (confirm(`Load the shared plan${from} (edited ${when})?\nThis replaces the plan on this device.`)) {
        const keepWho = S.who;
        applyImported(obj);
        S.who = keepWho; save();
      }
    } catch (e) { toast("Share link is broken or incomplete"); }
  }

  function askWho() {
    if (S.who) return;
    openModal(`<h3>Welcome! Who's using this phone?</h3><p class="small muted">Used to label your picks, shared plans and places you add.</p>
      <div class="row wrap"><button class="btn primary" id="whoMe">${esc(PEOPLE.me)}</button><button class="btn primary" id="whoWife">${esc(PEOPLE.wife)}</button></div>`, (el) => {
      $("#whoMe", el).onclick = () => { S.who = "me"; save(); closeModal(); };
      $("#whoWife", el).onclick = () => { S.who = "wife"; save(); closeModal(); };
    });
  }

  function checkPlanUpdate() {
    const LV = "jp26-lastver";
    const last = localStorage.getItem(LV);
    localStorage.setItem(LV, T.version);
    if (S.days && S.base !== T.version) {
      openModal(`<h3>✨ The plan was updated</h3>
        <p class="small">This phone has its own edited copy of the itinerary, so it isn't showing the latest version (new times, booking info, alternatives).</p>
        <p class="small muted">Loading the update keeps your checkmarks, notes, favorites, expenses and booking statuses. Only itinerary edits (reordered, swapped or added stops) are replaced.</p>
        <div class="row wrap"><button class="btn primary" id="loadNew">Load updated plan</button><button class="btn" id="keepMine">Keep my version</button></div>`, (el) => {
        $("#loadNew", el).onclick = () => { checkpoint(); S.days = null; touch("days"); closeModal(); render(); toast("Updated plan loaded", { undo: true }); };
        $("#keepMine", el).onclick = () => { S.base = T.version; save(); closeModal(); };
      });
      return true;
    }
    if (last && last !== T.version) setTimeout(() => toast("✨ App updated to the latest version"), 900);
    return false;
  }

  render();
  ensureSync();
  checkImportHash().then(() => { if (!S.who) askWho(); else checkPlanUpdate(); });
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
