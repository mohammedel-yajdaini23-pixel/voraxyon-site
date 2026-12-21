/* =====================================================================
   VORAXYON STUDIO — site behaviour
   Needs the CONFIG object defined in index.html.
   ===================================================================== */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const LITE = root.classList.contains("lite");
const REDUCE = matchMedia("(prefers-reduced-motion:reduce)").matches;
const FINE = matchMedia("(pointer:fine) and (hover:hover)").matches;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const EASE_IO = "cubic-bezier(.7,0,.2,1)";
let P = 0; // hero scroll progress 0..1 (shared with the WebGL fog)

/* ---------- Toast ---------- */
const toastEl = $("#toast");
let toastT;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove("show"), 2600);
}

/* ---------- Links from CONFIG (one place to edit) ---------- */
$$('[data-steam="list"]').forEach(a => wireExternal(a, CONFIG.steamGamesUrl, "Steam page coming soon"));
$$('[data-steam="featured"]').forEach(a => wireExternal(a, CONFIG.steamFeaturedUrl || CONFIG.steamGamesUrl, "Steam page coming soon"));
const PLATFORMS = { epic: ["epicUrl", "Epic Games"], ps: ["psUrl", "PlayStation"], xbox: ["xboxUrl", "Xbox"] };
$$("[data-platform]").forEach(a => {
  const [key, name] = PLATFORMS[a.dataset.platform], url = CONFIG[key];
  wireExternal(a, url, name + " version coming soon");
});
$$("[data-social]").forEach(a => wireExternal(a, CONFIG[a.dataset.social], a.textContent.trim() + " link coming soon"));
function wireExternal(a, url, soonMsg) {
  if (url) { a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer"; a.classList.remove("soon"); a.removeAttribute("role"); return; }
  a.setAttribute("aria-disabled", "true");
  a.addEventListener("click", e => { e.preventDefault(); toast(soonMsg); });
}

/* =====================================================================
   BOOT SEQUENCE
   ===================================================================== */
const boot = (() => {
  let done = false;
  const finish = () => {
    if (done) return; done = true;
    root.classList.add("booted", "ready");
    document.body.classList.remove("lock");
  };
  root.classList.add("nobout");   // loading screen removed: site opens instantly
  if (true) {
    requestAnimationFrame(() => root.classList.add("ready"));
    return { finish };
  }
  document.body.classList.add("lock");
  const bar = $("#bootBar"), num = $("#bootN");
  const t0 = performance.now(), DUR = 1300;
  const tick = now => {
    const k = Math.min(1, (now - t0) / DUR), e = 1 - Math.pow(1 - k, 3);
    bar.style.transform = "scaleX(" + e.toFixed(3) + ")";
    num.textContent = String(Math.round(e * 100)).padStart(3, "0");
    if (k < 1) requestAnimationFrame(tick);
    else open();
  };
  async function open() {
    root.classList.add("boot-go");
    await sleep(520);
    root.classList.add("boot-out");
    await sleep(450);
    root.classList.add("ready");           // hero intro starts as the halves part
    await sleep(600);
    try { sessionStorage.setItem("vxboot", "1"); } catch (e) {}
    finish();
  }
  requestAnimationFrame(tick);
  setTimeout(finish, 4500);               // hard failsafe — never trap the visitor
  return { finish };
})();

/* =====================================================================
   BLADE PAGE TRANSITION
   ===================================================================== */
const wipe = $("#wipe"), wa = $(".wa", wipe), wb = $(".wb", wipe), wt = $(".wt", wipe), wTitle = $("#wipeT");
const SK = "skewX(-14deg)";
let busy = false;
const TITLES = { top: "Home", about: "About", games: "Games", upcoming: "Radar", news: "News", media: "Media", duel: "The Duel", community: "Community" };
async function goTo(id) {
  const target = id === "top" ? $("#top") : document.getElementById(id);
  if (!target || busy) return;
  const y = id === "top" ? 0 : target.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(root).getPropertyValue("--nav-h")) || 72) + 1;
  const jump = () => { scrollTo({ top: Math.max(0, y), behavior: "instant" }); history.replaceState(null, "", id === "top" ? location.pathname + location.search : "#" + id); };
  const L = window.__lenis;
  if (L && !REDUCE) { L.scrollTo(Math.max(0, y), { duration: 1.5, easing: t => 1 - Math.pow(1 - t, 4) }); history.replaceState(null, "", id === "top" ? location.pathname + location.search : "#" + id); return; }
  if (REDUCE || Math.abs(y - scrollY) < 60) { scrollTo({ top: Math.max(0, y), behavior: REDUCE ? "instant" : "smooth" }); return; }
  scrollTo({ top: Math.max(0, y), behavior: "smooth" });
  history.replaceState(null, "", id === "top" ? location.pathname + location.search : "#" + id);
}
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented) return;
  const id = a.getAttribute("href").slice(1);
  if (!id || a.getAttribute("aria-disabled") === "true") return;
  if (id !== "top" && !document.getElementById(id)) return;
  e.preventDefault();
  closeMenu();
  const dlg = a.closest("dialog"); if (dlg) dlg.close();
  goTo(id);
});

/* =====================================================================
   MOBILE MENU
   ===================================================================== */
const menuBtn = $("#menuBtn"), mnav = $("#mnav");
function setMenu(open) {
  mnav.classList.toggle("open", open);
  mnav.setAttribute("aria-hidden", String(!open));
  mnav.inert = !open;
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  document.body.classList.toggle("lock", open);
}
function closeMenu() { if (mnav.classList.contains("open")) setMenu(false); }
menuBtn.addEventListener("click", () => setMenu(!mnav.classList.contains("open")));
addEventListener("keydown", e => { if (e.key === "Escape") closeMenu(); });
addEventListener("resize", () => { if (innerWidth > 980) closeMenu(); }, { passive: true });

/* =====================================================================
   SCROLL ENGINE: progress, header, active link, parallax numerals, to-top
   ===================================================================== */
(() => {
  const hdr = $("#hdr"), hero = $(".hero") || $(".hero-cine"), prog = $("#prog"), top = $("#toTop"), copy = $(".hero-copy") || $(".hc-copy");
  const bgs = $$("[data-bp]");
  let maxScroll = 1, h = innerHeight, raf = 0, lastY = 0;
  const measure = () => { h = innerHeight; maxScroll = Math.max(1, document.documentElement.scrollHeight - h); };
  addEventListener("resize", measure, { passive: true });
  addEventListener("load", measure);
  measure();
  const run = () => {
    raf = 0;
    const y = scrollY;
    hdr.classList.toggle("scrolled", y > 24);
    hdr.classList.toggle("hide", y > h * 1.2 && y > lastY + 4 && !mnav.classList.contains("open"));
    if (y < lastY - 4) hdr.classList.remove("hide");
    lastY = y;
    top.classList.toggle("show", y > h * 1.2);
    prog.style.transform = "scaleX(" + Math.min(1, y / maxScroll).toFixed(4) + ")";
    if (hero && y < h * 1.3) {
      P = Math.min(1, y / (h * .9));
      hero.style.setProperty("--p", P.toFixed(3));
      if (copy && !LITE && !REDUCE) { copy.style.transform = "translate3d(0," + (P * -40).toFixed(1) + "px,0)"; copy.style.opacity = (1 - P * .9).toFixed(3); }
    }
    if (!LITE && !REDUCE) bgs.forEach(s => {
      const r = s.getBoundingClientRect();
      if (r.bottom < 0 || r.top > h) return;
      s.style.setProperty("--bp", ((r.top + r.height / 2 - h / 2) / h).toFixed(3));
    });
  };
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(run); }, { passive: true });
  run();
  top.addEventListener("click", () => goTo("top"));

  // active nav link
  const links = $$("nav a.l");
  const map = new Map(links.map(a => [a.getAttribute("href").slice(1), a]));
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(l => l.classList.remove("active"));
    const a = map.get(e.target.id === "upcoming" ? "games" : e.target.id);
    if (a) a.classList.add("active");
  }), { rootMargin: "-45% 0px -50% 0px" });
  ["about", "games", "upcoming", "news", "media", "duel", "community"].forEach(id => { const el = document.getElementById(id); if (el) spy.observe(el); });
})();

/* =====================================================================
   REVEALS: scroll-in, split headlines, count-up
   ===================================================================== */
(() => {
  // split headings into masked words
  $$("[data-split]").forEach(h => {
    const text = h.textContent.trim();
    h.setAttribute("aria-label", text);
    h.textContent = "";
    text.split(/\s+/).forEach((word, k) => {
      const w = document.createElement("span"); w.className = "w"; w.setAttribute("aria-hidden", "true");
      const i = document.createElement("span"); i.className = "wi"; i.style.setProperty("--k", k); i.textContent = word;
      w.appendChild(i); h.appendChild(w);
      h.appendChild(document.createTextNode(" "));
    });
  });
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    if (e.target.matches(".stats")) countUp(e.target);
    io.unobserve(e.target);
  }), { threshold: .14, rootMargin: "0px 0px -6% 0px" });
  $$("[data-r],[data-split]").forEach(el => io.observe(el));

  function countUp(box) {
    $$("[data-count]", box).forEach(el => {
      const to = +el.dataset.count, sup = el.querySelector("sup"), t0 = performance.now();
      const node = el.firstChild;
      const step = now => {
        const k = Math.min(1, (now - t0) / 1400), v = Math.round(to * (1 - Math.pow(1 - k, 4)));
        node.nodeValue = String(v).padStart(2, "0");
        if (k < 1) requestAnimationFrame(step);
      };
      REDUCE ? (node.nodeValue = String(to).padStart(2, "0")) : requestAnimationFrame(step);
    });
  }
})();

/* =====================================================================
   HERO SHOWCASE SLIDER
   ===================================================================== */
const showcase = (() => {
  const cards = $$(".gcard");
  const D = cards.map(c => c.dataset);
  const hero = $(".hero"), imgs = $$(".stage-frame img"), rail = $$(".rail-btn");
  const scN = $("#scN"), scTag = $("#scTag"), scTitle = $("#scTitle"), scTxt = $("#scTxt");
  if (!hero || !imgs.length || !rail.length || !cards.length || !scN || !scTxt) return;
  const AUTO = 6500;
  let i = 0, timer = 0, paused = false, started = false, tStart = 0, left = AUTO;
  hero.style.setProperty("--dur", AUTO + "ms");
  if (REDUCE) hero.classList.add("static");

  function show(n, user) {
    n = (n + D.length) % D.length;
    if (n === i && started) return;
    started = true;
    i = n;
    imgs.forEach((im, k) => im.classList.toggle("on", k === i));
    rail.forEach((b, k) => { b.setAttribute("aria-selected", String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    scTxt.classList.add("swap");
    setTimeout(() => {
      scN.textContent = String(i + 1).padStart(2, "0");
      scTag.textContent = D[i].tag; scTitle.textContent = D[i].title;
      scTxt.classList.remove("swap");
    }, 220);
    hero.style.setProperty("--g", D[i].glow);
    // restart the progress animation on the active tab
    const b = rail[i]; b.style.animation = "none"; void b.offsetWidth; b.style.animation = "";
    const bar = b; bar.classList.remove("restart"); void bar.offsetWidth;
    schedule(AUTO);
  }
  function schedule(ms) {
    clearTimeout(timer); left = ms; tStart = performance.now();
    if (REDUCE || paused || document.hidden) return;
    timer = setTimeout(() => show(i + 1), ms);
  }
  function pause() { if (paused) return; paused = true; hero.classList.add("paused"); clearTimeout(timer); left = Math.max(300, left - (performance.now() - tStart)); }
  function resume() { if (!paused) return; paused = false; hero.classList.remove("paused"); schedule(left); }

  rail.forEach((b, k) => {
    b.tabIndex = k === 0 ? 0 : -1;
    b.addEventListener("click", () => show(k, true));
    b.addEventListener("keydown", e => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault(); const n = (i + (e.key === "ArrowRight" ? 1 : -1) + D.length) % D.length;
        show(n, true); rail[n].focus();
      }
    });
  });
  $("#scNext").addEventListener("click", () => show(i + 1, true));
  $("#scPrev").addEventListener("click", () => show(i - 1, true));
  const stage = $(".hero-stage");
  stage.addEventListener("pointerenter", pause);
  stage.addEventListener("pointerleave", resume);
  $("#rail").addEventListener("pointerenter", pause);
  $("#rail").addEventListener("pointerleave", resume);
  document.addEventListener("visibilitychange", () => document.hidden ? (clearTimeout(timer)) : schedule(left));
  // swipe
  let sx = 0;
  stage.addEventListener("pointerdown", e => { sx = e.clientX; });
  stage.addEventListener("pointerup", e => { const d = e.clientX - sx; if (Math.abs(d) > 50) show(i + (d < 0 ? 1 : -1), true); });
  // only run while hero is on screen
  new IntersectionObserver(e => e[0].isIntersecting ? resume() : pause()).observe(hero);
  // details
  const open = () => openDossier(cards[i]);
  $("#scDetails").addEventListener("click", open);
  $(".stage-frame").addEventListener("click", e => { if (!e.target.closest("button")) open(); });
  show(0);
  return { show };
})();

/* =====================================================================
   CATALOG: filters (view-transition morph), dossier dialog
   ===================================================================== */
(() => {
  const fbtns = $$(".fbtn"), cards = $$(".gcard");
  fbtns.forEach(fb => fb.addEventListener("click", () => {
    const f = fb.dataset.filter;
    const run = () => {
      fbtns.forEach(b => b.setAttribute("aria-pressed", String(b === fb)));
      cards.forEach(c => c.classList.toggle("hidden", f !== "all" && c.dataset.cat !== f));
    };
    if (document.startViewTransition && !REDUCE) document.startViewTransition(run); else run();
  }));
})();

function openDossier(card) {
  const dlg = $("#gdlg"), d = card.dataset;
  $("#gdTag").textContent = d.tag; $("#gdTitle").textContent = d.title; $("#gdDesc").textContent = d.desc;
  $("#gdGenre").textContent = d.genre; $("#gdPlayers").textContent = d.players; const _gv = $("#gdView"); if (_gv) _gv.textContent = d.view || "";
  dlg.style.setProperty("--c", d.glow);
  const m = $("#gdMedia"); m.textContent = "";
  const im = document.createElement("img"); im.src = d.img; im.alt = d.title + " logo"; m.appendChild(im);
  dlg.showModal();
}
$$("[data-dossier]").forEach(b => b.addEventListener("click", () => openDossier(b.closest(".gcard"))));
$$(".gart").forEach(a => a.addEventListener("click", () => openDossier(a.closest(".gcard"))));
$("#gdNotify") && $("#gdNotify").addEventListener("click", () => $("#gdlg").close());

/* dialogs: close buttons + backdrop click */
$$("dialog").forEach(dlg => {
  $$("[data-close]", dlg).forEach(b => b.addEventListener("click", () => dlg.close()));
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", () => document.body.classList.toggle("lock", mnav.classList.contains("open")));
  dlg.addEventListener("cancel", () => {});
});

/* =====================================================================
   TRAILER + LIGHTBOX
   ===================================================================== */
(() => {
  const f = $("#trailerBtn"), dl = $("#tdlg"), box = $("#tbox"), cap = $("#tcap"), defCap = cap ? cap.textContent : "";
  const open = () => {
    const u = (f.dataset.trailer || "").trim();
    if (!u) { cap.textContent = "Trailer coming soon — check back shortly"; toast("Trailer coming soon"); setTimeout(() => { cap.textContent = defCap; }, 2600); return; }
    box.innerHTML = /\.(mp4|webm)(\?|$)/i.test(u)
      ? '<video poster="media/poster.jpg" controls autoplay playsinline><source src="' + u + '" type="video/mp4"><source src="' + u.replace(/\.mp4/i, ".webm") + '" type="video/webm"></video>'
      : '<iframe src="' + u + (u.includes("?") ? "&" : "?") + 'autoplay=1&rel=0" allow="autoplay;fullscreen;encrypted-media" allowfullscreen></iframe>';
    dl.showModal();
  };
  if (f) { f.addEventListener("click", open); f.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } }); }
  dl.addEventListener("close", () => { box.innerHTML = ""; });

  const lb = $("#lb"), im = $("#lbi"), lbc = $("#lbc"), ts = $$("[data-lb]");
  let i = 0, sx = 0;
  const show = k => {
    i = (k + ts.length) % ts.length;
    const src = ts[i].querySelector("img");
    im.classList.add("swap");
    setTimeout(() => { im.src = src.src; im.alt = src.alt; im.classList.remove("swap"); }, REDUCE ? 0 : 160);
    lbc.textContent = String(i + 1).padStart(2, "0") + " / " + String(ts.length).padStart(2, "0") + "  ·  " + ts[i].querySelector("b").textContent;
  };
  ts.forEach((t, k) => t.addEventListener("click", () => { lb.showModal(); im.src = t.querySelector("img").src; show(k); }));
  $("#lbp") && $("#lbp").addEventListener("click", () => show(i - 1));
  $("#lbn") && $("#lbn").addEventListener("click", () => show(i + 1));
  lb.addEventListener("keydown", e => { if (e.key === "ArrowLeft") show(i - 1); if (e.key === "ArrowRight") show(i + 1); });
  lb.addEventListener("pointerdown", e => sx = e.clientX);
  lb.addEventListener("pointerup", e => { const d = e.clientX - sx; if (Math.abs(d) > 55) show(i + (d < 0 ? 1 : -1)); });
})();

/* =====================================================================
   DESKTOP-ONLY POLISH: card tilt + spotlight, magnetic buttons, cursor, blade trail
   ===================================================================== */
if (FINE && !LITE && !REDUCE) {
  // 3D tilt + spotlight
  $$(".gcard").forEach(c => {
    c.addEventListener("pointermove", e => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty("--mx", (x * 100).toFixed(1) + "%"); c.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      c.style.setProperty("--ry", ((x - .5) * 7).toFixed(2) + "deg"); c.style.setProperty("--rx", ((.5 - y) * 6).toFixed(2) + "deg");
    });
    c.addEventListener("pointerleave", () => { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
  });
  // magnetic buttons
  $$(".mag").forEach(b => {
    b.addEventListener("pointermove", e => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * .18).toFixed(1)}px,${((e.clientY - r.top - r.height / 2) * .28).toFixed(1)}px)`;
    });
    b.addEventListener("pointerleave", () => { b.style.transform = ""; });
  });
}

if (FINE && !LITE) {
  // arrow cursor is native (see CSS). This only drives the little hover label ("Play", "Details").
  const c = $("#cur"), lbl = $("#curL");
  let x = 0, y = 0, ax = 0, ay = 0, on = 0, raf = 0;
  const tick = () => {
    ax += (x - ax) * .3; ay += (y - ay) * .3;
    c.style.transform = "translate3d(" + ax.toFixed(1) + "px," + ay.toFixed(1) + "px,0)";
    raf = (Math.abs(x - ax) > .15 || Math.abs(y - ay) > .15) ? requestAnimationFrame(tick) : 0;
  };
  addEventListener("pointermove", e => {
    if (e.pointerType === "touch") return;
    x = e.clientX; y = e.clientY;
    if (!on) { on = 1; ax = x; ay = y; c.classList.add("on"); }
    const t = e.target.closest("[data-cursor]");
    if (t && !e.target.closest("dialog")) { lbl.textContent = t.dataset.cursor; c.classList.add("lbl"); }
    else c.classList.remove("lbl");
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });
  root.addEventListener("pointerleave", () => c.classList.remove("on"));

  // blade trail
  if (!REDUCE) {
    const cv = $("#trail"), g = cv.getContext("2d");
    let pts = [], r2 = 0;
    const rs = () => { cv.width = innerWidth; cv.height = innerHeight; };
    rs(); addEventListener("resize", rs, { passive: true });
    const draw = () => {
      g.clearRect(0, 0, cv.width, cv.height);
      const now = performance.now();
      pts = pts.filter(p => now - p.t < 300);
      for (let k = 1; k < pts.length; k++) {
        const a = pts[k - 1], b = pts[k], q = 1 - (now - b.t) / 300;
        g.strokeStyle = "rgba(229,72,93," + (q * .8).toFixed(3) + ")";
        g.lineWidth = 2 * q + .3; g.lineCap = "round";
        g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      }
      r2 = pts.length ? requestAnimationFrame(draw) : 0;
    };
    addEventListener("pointermove", e => {
      if (e.pointerType === "touch") return;
      pts.push({ x: e.clientX, y: e.clientY, t: performance.now() });
      if (!r2) r2 = requestAnimationFrame(draw);
    }, { passive: true });
  }
}

/* =====================================================================
   HERO WEBGL FOG (desktop only)
   ===================================================================== */
(() => {
  if (LITE || REDUCE) return;
  const cv = $("#gl"); if (!cv) return; const hero = cv.parentElement;
  const gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return;
  const fs = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 R,M;uniform float T,S;uniform vec3 C;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.02+7.3;a*=.5;}return s;}
void main(){
 vec2 p=(gl_FragCoord.xy-.5*R)/R.y,m=(M-.5*R)/R.y;
 vec2 q=vec2(fbm(p*2.+T*.05),fbm(p*2.+5.2-T*.04));
 float f=fbm(p*2.3+q*1.8+T*.03);
 float l=smoothstep(.62,0.,length(p-m));
 float fog=f*(.16+1.35*l);
 vec3 col=vec3(.022,.008,.01)+fog*vec3(.75,.16,.2)*.4;
 vec2 d=vec2(cos(-.21),sin(-.21)),nr=vec2(-d.y,d.x);
 float age=T-C.z;vec2 cp=(C.xy-.5*R)/R.y;
 float dr=length(p-cp)-age*.8;
 float ring=exp(-dr*dr*140.)*exp(-age*1.7);
 float sl=exp(-abs(dot(p-cp,nr))*260.)*(1.-smoothstep(age*1.8-.5,age*1.8,abs(dot(p-cp,d))))*exp(-age*2.);
 col+=(ring*.35+sl*1.2)*vec3(.95,.76,.72);
 col*=1.-.55*smoothstep(.3,1.,length(p*vec2(.8,1.)));
 col*=1.-S*.75;
 gl_FragColor=vec4(col,1.);
}`;
  const sh = (t, c) => { const o = gl.createShader(t); gl.shaderSource(o, c); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(pr, "a");
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const U = k => gl.getUniformLocation(pr, k);
  const uR = U("R"), uM = U("M"), uT = U("T"), uS = U("S"), uC = U("C");
  const dpr = Math.min(devicePixelRatio || 1, 1.25);
  let w, h, mx, my, tx, ty, cx = 0, cy = 0, ct = -99, vis = 1, idle = 0, t0 = performance.now(), lw = 0, raf = 0;
  const rs = () => {
    lw = cv.clientWidth;
    w = cv.width = Math.round(cv.clientWidth * dpr); h = cv.height = Math.round(cv.clientHeight * dpr);
    gl.viewport(0, 0, w, h); mx = tx = w / 2; my = ty = h * .55;
  };
  rs();
  addEventListener("resize", () => { if (cv.clientWidth !== lw) rs(); }, { passive: true });
  cv.addEventListener("webglcontextlost", e => { e.preventDefault(); vis = 0; });
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * dpr, (r.height - (e.clientY - r.top)) * dpr]; };
  addEventListener("pointermove", e => { [tx, ty] = pos(e); idle = performance.now(); }, { passive: true });
  hero.addEventListener("pointerdown", e => { [cx, cy] = pos(e); ct = (performance.now() - t0) / 1000; }, { passive: true });
  const frame = () => {
    if (!vis || document.hidden) { raf = 0; return; }
    const now = performance.now(), T = (now - t0) / 1000;
    if (now - idle > 3500) { tx = w * (.5 + .26 * Math.sin(T * .3)); ty = h * (.55 + .11 * Math.cos(T * .23)); }
    mx += (tx - mx) * .07; my += (ty - my) * .07;
    gl.uniform2f(uR, w, h); gl.uniform2f(uM, mx, my); gl.uniform1f(uT, T); gl.uniform1f(uS, P); gl.uniform3f(uC, cx, cy, ct);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = requestAnimationFrame(frame);
  };
  const sync = () => { if (vis && !document.hidden && !raf) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(e => { vis = e[0].isIntersecting; sync(); }).observe(hero);
  document.addEventListener("visibilitychange", sync);
  sync();
})();

/* =====================================================================
   NEWSLETTER (opens visitor's mail app)
   ===================================================================== */
$("#nl").addEventListener("submit", e => {
  e.preventDefault();
  const em = $("#em"), ck = $("#ck"), msg = $("#fmsg"), v = em.value.trim();
  msg.classList.remove("err"); em.removeAttribute("aria-invalid");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { msg.classList.add("err"); em.setAttribute("aria-invalid", "true"); msg.textContent = "Please enter a valid email address, like name@example.com."; em.focus(); return; }
  if (!ck.checked) { msg.classList.add("err"); msg.textContent = "Please tick the box to agree."; ck.focus(); return; }
  if (typeof CONFIG !== "undefined" && CONFIG.newsletterUrl) {
    msg.textContent = "Sending...";
    fetch(CONFIG.newsletterUrl, { method: "POST", headers: { Accept: "application/json" }, body: new FormData(e.target.closest("form") || e.target) })
      .then(r => { if (!r.ok) throw 0; msg.textContent = "You're in. Welcome to the vault."; e.target.reset(); })
      .catch(() => { msg.classList.add("err"); msg.textContent = "Something went wrong. Please try again."; });
    return;
  }
  location.href = "mailto:contact@voraxyon.studio?subject=" + encodeURIComponent("Newsletter sign-up") + "&body=" + encodeURIComponent("Please add me to the Voraxyon newsletter: " + v);
  msg.textContent = "Your mail app should open. Send the message to finish signing up.";
});

/* =====================================================================
   THE DUEL
   ===================================================================== */
(() => {
  const st = $("#arena"), say = $("#say"), sub = $("#sub"), K = "vxbest";
  let state = "idle", t0 = 0, tm, best = 0, last = 0;
  try { best = +localStorage.getItem(K) || 0; } catch (e) {}
  const rk = ms => ms < 190 ? "Void Blade" : ms < 240 ? "Kensei" : ms < 300 ? "Samurai" : ms < 400 ? "Ashigaru" : "Farmer";
  const paint = () => {
    $("#last").textContent = last ? last + " ms" : "-";
    $("#best").textContent = best ? best + " ms" : "-";
    $("#rank").textContent = best ? rk(best) : "-";
  };
  paint();
  const reset = () => { clearTimeout(tm); st.classList.remove("go", "bad", "hit"); void st.offsetWidth; state = "idle"; };
  function begin() {
    reset(); state = "wait"; say.textContent = "Hold your nerve..."; sub.textContent = "Wait for the flash";
    tm = setTimeout(() => { state = "go"; st.classList.add("go"); say.textContent = "CUT!"; sub.textContent = ""; t0 = performance.now(); }, 1400 + Math.random() * 3200);
  }
  function act() {
    if (state === "idle") return begin();
    if (state === "wait") { reset(); st.classList.add("bad"); say.textContent = "Too soon. Dishonor."; sub.textContent = "Tap to try again"; return; }
    if (state === "go") {
      const ms = Math.round(performance.now() - t0); state = "done"; last = ms;
      if (!best || ms < best) { best = ms; try { localStorage.setItem(K, ms); } catch (e) {} }
      st.classList.remove("go"); st.classList.add("hit");
      say.textContent = ms + " ms"; sub.textContent = rk(ms) + ". Tap to duel again";
      paint(); $("#share").disabled = false; return;
    }
    if (state === "done") { reset(); begin(); }
  }
  st.addEventListener("pointerdown", e => { e.preventDefault(); act(); });
  st.addEventListener("keydown", e => { if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); if (!e.repeat) act(); } });
  $("#share").addEventListener("click", async () => {
    const t = "I cut in " + last + " ms (" + rk(last) + ") in The Duel at voraxyon.studio. Can you beat me?";
    try {
      if (navigator.share) await navigator.share({ text: t, url: "https://voraxyon.studio/#duel" });
      else { await navigator.clipboard.writeText(t + " https://voraxyon.studio/#duel"); toast("Copied. Paste it anywhere."); }
    } catch (e) {}
  });
})();

})();
